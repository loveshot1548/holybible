// src/components/HaesungRealAcousticDrumEngine.js
// 해성교회 VJ & 뮤직 스튜디오 — 14피스 실사 어쿠스틱 드럼 오디오 엔진 & 실시간 5선 드럼 악보
// - 1순위: 로컬 HD 스튜디오 샘플 (/samples/drums/*.mp3|*.wav — Download_RealDrum_HD_Samples.bat 1클릭 설치)
// - 2순위: 검증된 오픈소스 리얼 어쿠스틱 드럼 CDN 자동 로드 (Tone.js Acoustic Kit + jsDelivr 미러)
// - 3순위: 커스텀 WAV/MP3 파일·폴더 즉시 로드
// - v2 음질 교정: 클리핑 제거 · 따뜻한 스튜디오 룸 리버브 · 3밴드 실사 심벌(징/금속 울림 0%) · 구버전 v1 WAV 자동 격리
import React from 'react';

const TONE_ACOUSTIC_CDN_1 = 'https://tonejs.github.io/audio/drum-samples/acoustic-kit';
const TONE_ACOUSTIC_CDN_2 = 'https://cdn.jsdelivr.net/gh/Tonejs/audio@master/drum-samples/acoustic-kit';

export const ACOUSTIC_DRUM_PIECES = [
  { id: 'kick', label: 'KICK', ko: '킥·베이스', key: '1', altKey: 'b', pan: 0.0, group: 'core', color: '#38BDF8', staffId: 'kick' },
  { id: 'snare', label: 'SNARE', ko: '스네어', key: '2', altKey: 'v', pan: -0.08, group: 'core', color: '#F43F5E', staffId: 'snare' },
  { id: 'rim', label: 'RIM / X-STK', ko: '발라드 림샷', key: '3', altKey: 'c', pan: -0.10, group: 'core', color: '#FB7185', staffId: 'snare' },
  { id: 'hhc', label: 'HI-HAT', ko: '하이햇', key: '4', altKey: 'f', pan: -0.38, group: 'cymbal', color: '#FBBF24', staffId: 'hihat' },
  { id: 'hho', label: 'OPEN HAT', ko: '오픈햇', key: '5', altKey: 'g', pan: -0.38, group: 'cymbal', color: '#F59E0B', staffId: 'hihat' },
  { id: 'hhp', label: 'HH PEDAL', ko: '하이햇 페달', key: '6', altKey: 'x', pan: -0.40, group: 'cymbal', color: '#D97706', staffId: 'hhp' },
  { id: 'tomH', label: 'TOM 1 (H)', ko: '하이탐탐1', key: '7', altKey: 'r', pan: -0.24, group: 'tom', color: '#F97316', staffId: 'tom1' },
  { id: 'tomM', label: 'TOM 2 (M)', ko: '미들탐탐2', key: '8', altKey: 't', pan: 0.12, group: 'tom', color: '#EA580C', staffId: 'tom2' },
  { id: 'tomF', label: 'TOM 3 (L)', ko: '로우탐탐3', key: '9', altKey: 'y', pan: 0.42, group: 'tom', color: '#C2410C', staffId: 'tom3' },
  { id: 'crashL', label: 'CRASH L', ko: '크래쉬 L', key: '0', altKey: 'q', pan: -0.52, group: 'cymbal', color: '#EAB308', staffId: 'crash' },
  { id: 'crashR', label: 'CRASH R', ko: '크래쉬 R', key: '-', altKey: 'p', pan: 0.52, group: 'cymbal', color: '#CA8A04', staffId: 'crash' },
  { id: 'ride', label: 'RIDE', ko: '라이드 심벌', key: '=', altKey: 'u', pan: 0.46, group: 'cymbal', color: '#FACC15', staffId: 'ride' },
  { id: 'rideBell', label: 'RIDE BELL', ko: '라이드 벨', key: 'I', altKey: 'i', pan: 0.44, group: 'cymbal', color: '#FDE047', staffId: 'ride' },
  { id: 'clap', label: 'CLAP', ko: '워십 클랩', key: 'W', altKey: 'w', pan: 0.06, group: 'aux', color: '#34D399', staffId: 'snare' }
];

export const SEQUENCER_DRUM_LANES = [
  ACOUSTIC_DRUM_PIECES[9],  // crashL
  ACOUSTIC_DRUM_PIECES[11], // ride
  ACOUSTIC_DRUM_PIECES[4],  // hho
  ACOUSTIC_DRUM_PIECES[3],  // hhc
  ACOUSTIC_DRUM_PIECES[5],  // hhp (하이햇 페달)
  ACOUSTIC_DRUM_PIECES[6],  // tomH (하이탐1)
  ACOUSTIC_DRUM_PIECES[7],  // tomM (미들탐2)
  ACOUSTIC_DRUM_PIECES[8],  // tomF (로우탐3)
  ACOUSTIC_DRUM_PIECES[1],  // snare
  ACOUSTIC_DRUM_PIECES[2],  // rim
  ACOUSTIC_DRUM_PIECES[13], // clap
  ACOUSTIC_DRUM_PIECES[0]   // kick
];

export function normalizeDrumPieceId(rawId) {
  const s = String(rawId || 'kick').trim();
  const map = {
    kick: 'kick', bass: 'kick', bd: 'kick',
    snare: 'snare', sd: 'snare',
    rim: 'rim', rimshot: 'rim', cross_stick: 'rim', sidestick: 'rim',
    hhc: 'hhc', hihat: 'hhc', hat: 'hhc', closed_hat: 'hhc', 'hh-c': 'hhc',
    hho: 'hho', openhat: 'hho', open_hat: 'hho', 'hh-o': 'hho',
    hhp: 'hhp', pedal: 'hhp', hh_pedal: 'hhp', foot_hat: 'hhp', 'hh-p': 'hhp',
    tomH: 'tomH', tom_h: 'tomH', tom1: 'tomH', 'tom-h': 'tomH', high_tom: 'tomH',
    tomM: 'tomM', tom_m: 'tomM', tom2: 'tomM', 'tom-m': 'tomM', mid_tom: 'tomM', tom: 'tomM',
    tomF: 'tomF', tom_l: 'tomF', tom3: 'tomF', 'tom-l': 'tomF', floor_tom: 'tomF', low_tom: 'tomF',
    crashL: 'crashL', crash: 'crashL', crash_l: 'crashL', crash1: 'crashL',
    crashR: 'crashR', crash_r: 'crashR', crash2: 'crashR',
    ride: 'ride', ride_cymbal: 'ride',
    rideBell: 'rideBell', ride_bell: 'rideBell', bell: 'rideBell',
    clap: 'clap', handclap: 'clap'
  };
  return map[s] || map[s.toLowerCase()] || 'kick';
}

const SAMPLE_SOURCES = {
  kick: ['/samples/drums/kick.mp3', '/samples/drums/kick.wav', `${TONE_ACOUSTIC_CDN_1}/kick.mp3`, `${TONE_ACOUSTIC_CDN_2}/kick.mp3`],
  snare: ['/samples/drums/snare.mp3', '/samples/drums/snare.wav', `${TONE_ACOUSTIC_CDN_1}/snare.mp3`, `${TONE_ACOUSTIC_CDN_2}/snare.mp3`],
  rim: ['/samples/drums/rim.wav', '/samples/drums/rim.mp3'],
  hhc: ['/samples/drums/hihat.mp3', '/samples/drums/hihat.wav', `${TONE_ACOUSTIC_CDN_1}/hihat.mp3`, `${TONE_ACOUSTIC_CDN_2}/hihat.mp3`],
  hho: ['/samples/drums/openhat.wav', '/samples/drums/openhat.mp3'],
  hhp: ['/samples/drums/hh_pedal.wav', '/samples/drums/hh_pedal.mp3'],
  tomH: ['/samples/drums/tom1.mp3', '/samples/drums/tom1.wav', `${TONE_ACOUSTIC_CDN_1}/tom1.mp3`, `${TONE_ACOUSTIC_CDN_2}/tom1.mp3`],
  tomM: ['/samples/drums/tom2.mp3', '/samples/drums/tom2.wav', `${TONE_ACOUSTIC_CDN_1}/tom2.mp3`, `${TONE_ACOUSTIC_CDN_2}/tom2.mp3`],
  tomF: ['/samples/drums/tom3.mp3', '/samples/drums/tom3.wav', `${TONE_ACOUSTIC_CDN_1}/tom3.mp3`, `${TONE_ACOUSTIC_CDN_2}/tom3.mp3`],
  crashL: ['/samples/drums/crash_l.wav', '/samples/drums/crash_l.mp3'],
  crashR: ['/samples/drums/crash_r.wav', '/samples/drums/crash_r.mp3'],
  ride: ['/samples/drums/ride.wav', '/samples/drums/ride.mp3'],
  rideBell: ['/samples/drums/ride_bell.wav', '/samples/drums/ride_bell.mp3'],
  clap: ['/samples/drums/clap.wav', '/samples/drums/clap.mp3']
};

export function createEmptyAcousticGrid(steps = 32) {
  const g = {};
  SEQUENCER_DRUM_LANES.forEach((l) => {
    g[l.id] = Array(steps).fill(false);
  });
  return g;
}

function makePattern32(def) {
  const g = createEmptyAcousticGrid(32);
  Object.entries(def || {}).forEach(([k, idxs]) => {
    if (!g[k]) return;
    idxs.forEach((i) => {
      if (i >= 0 && i < 32) g[k][i] = true;
    });
  });
  return g;
}

export const WORSHIP_DRUM_GROOVES_32 = [
  {
    id: 'ballad8',
    label: '워십 발라드 8비트',
    bpm: 72,
    grid: makePattern32({
      crashL: [0],
      hhc: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28],
      hho: [30],
      hhp: [4, 12, 20, 28],
      snare: [4, 12, 20, 28],
      tomH: [29],
      tomM: [30],
      tomF: [31],
      kick: [0, 6, 8, 16, 22, 24]
    })
  },
  {
    id: 'modern44',
    label: '모던 워십 4/4 드라이브',
    bpm: 120,
    grid: makePattern32({
      crashL: [0, 16],
      ride: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
      hhp: [4, 12, 20, 28],
      snare: [4, 12, 20, 28, 30],
      tomF: [2, 10, 18, 26, 31],
      kick: [0, 4, 8, 12, 16, 20, 24, 28]
    })
  },
  {
    id: 'acoustic_rim',
    label: '어쿠스틱 림샷·카혼',
    bpm: 84,
    grid: makePattern32({
      hhc: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
      hhp: [8, 24],
      rim: [4, 12, 20, 28],
      tomH: [14],
      tomM: [15],
      tomF: [30, 31],
      kick: [0, 3, 6, 10, 16, 19, 22, 26]
    })
  },
  {
    id: 'gospel16',
    label: '가스펠 16비트 그루브',
    bpm: 96,
    grid: makePattern32({
      crashL: [0],
      hhc: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29],
      hho: [15, 31],
      hhp: [4, 12, 20, 28],
      snare: [4, 9, 12, 15, 20, 25, 28],
      clap: [4, 12, 20, 28],
      tomH: [29],
      tomM: [30],
      tomF: [31],
      kick: [0, 3, 7, 10, 16, 19, 23, 26]
    })
  },
  {
    id: 'slow68',
    label: '6/8 슬로우 워십',
    bpm: 68,
    grid: makePattern32({
      crashL: [0],
      ride: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
      hhp: [6, 18, 30],
      rim: [6, 18],
      snare: [12, 24],
      tomF: [10, 22, 31],
      kick: [0, 8, 12, 16, 24, 28]
    })
  },
  {
    id: 'buildup',
    label: '코러스 크레센도 빌드업',
    bpm: 108,
    grid: makePattern32({
      crashL: [0, 16, 24, 28, 30],
      tomF: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 25, 26, 27, 28, 29, 30, 31],
      tomM: [16, 18, 20, 22, 26, 28, 30],
      tomH: [24, 26, 28, 29],
      snare: [4, 12, 20, 24, 26, 28, 29, 30, 31],
      kick: [0, 4, 8, 12, 16, 20, 24, 26, 28, 30]
    })
  }
];

// ★ v2 투명 스튜디오 드럼 엔진 (징 소리/금속 울림/클리핑 0% · 자연스러운 어쿠스틱 펀치!)
const V1_STALE_SYNTH_KEYS = new Set(['hho', 'hhp', 'rim', 'crashL', 'crashR', 'ride', 'rideBell', 'clap']);

class HaesungRealAcousticDrumEngine {
  constructor() {
    this.ctx = null;
    this.drumBus = null;
    this.compressor = null;
    this.masterGain = null;
    this.reverb = null;
    this.reverbGain = null;
    this.noiseBuf = null;
    this.buffers = {};
    this.bufferOrigins = {};
    this.bootPromise = null;
    this.activeOpenHatVoices = [];
    this.pieceMix = {};
    ACOUSTIC_DRUM_PIECES.forEach((p) => {
      this.pieceMix[p.id] = { vol: 1.0, mute: false };
    });
    this.listeners = new Set();
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emitStatus() {
    const summary = this.getSampleSummary();
    this.listeners.forEach((fn) => {
      try { fn(summary); } catch (_) {}
    });
  }

  getSampleSummary() {
    const ids = Object.keys(this.buffers);
    let localCount = 0;
    let cdnCount = 0;
    let customCount = 0;
    ids.forEach((id) => {
      const o = this.bufferOrigins[id];
      if (o === 'local') localCount++;
      else if (o === 'custom') customCount++;
      else cdnCount++;
    });
    return {
      totalLoaded: ids.length,
      totalPieces: ACOUSTIC_DRUM_PIECES.length,
      localCount,
      cdnCount,
      customCount,
      loadedIds: ids
    };
  }

  ensure() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      // ★ v2 클리핑을 유발하던 WaveShaper 제거 -> 원음 그대로 깨끗하고 단단한 드럼 버스!
      this.drumBus = this.ctx.createGain();
      this.drumBus.gain.value = 0.96;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 2.6;
      this.compressor.attack.value = 0.012;
      this.compressor.release.value = 0.13;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.95;

      // ★ v2 따뜻한 우드 스튜디오 룸 IR (0.85초 + 고역 자동 댐핑 -> 깡통/금속 울림 0%!)
      const sr = this.ctx.sampleRate;
      const irLen = Math.floor(sr * 0.85);
      const ir = this.ctx.createBuffer(2, irLen, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const prog = i / irLen;
          const env = Math.pow(1 - prog, 3.2);
          // 시간이 지날수록 고역이 자연스럽게 흡수되는 따뜻한 목재 룸 필터
          const damp = 0.22 * (1 - prog * 0.72) + 0.04;
          const raw = (Math.random() * 2 - 1) * env;
          lp += damp * (raw - lp);
          d[i] = lp * 0.85;
        }
      }
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = ir;
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.14;

      this.noiseBuf = this.ctx.createBuffer(2, sr * 3, sr);
      for (let ch = 0; ch < 2; ch++) {
        const nd = this.noiseBuf.getChannelData(ch);
        for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      }

      // 드라이 원음 100% 직결 + 은은한 스튜디오 룸 병렬 전송
      this.drumBus.connect(this.compressor);
      this.drumBus.connect(this.reverb);
      this.reverb.connect(this.reverbGain);
      this.reverbGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setReverbLevel(v = 0.30) {
    const ctx = this.ensure();
    if (ctx && this.reverbGain) {
      // 슬라이더 0~85% 구간을 자연스러운 룸 리버브(0~0.38)로 매핑
      const scaled = Math.max(0, Math.min(0.42, (Number(v) || 0) * 0.44));
      this.reverbGain.gain.setTargetAtTime(scaled, ctx.currentTime, 0.04);
    }
  }

  setMasterVolume(v = 0.95) {
    const ctx = this.ensure();
    if (ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1.2, v)), ctx.currentTime, 0.04);
    }
  }

  setPieceMix(pieceId, patch) {
    const id = normalizeDrumPieceId(pieceId);
    this.pieceMix[id] = { ...(this.pieceMix[id] || { vol: 1.0, mute: false }), ...patch };
  }

  getPieceMix(pieceId) {
    const id = normalizeDrumPieceId(pieceId);
    return this.pieceMix[id] || { vol: 1.0, mute: false };
  }

  async loadStudioSamples(force = false) {
    if (this.bootPromise && !force) return this.bootPromise;
    const ctx = this.ensure();
    if (!ctx) return this.getSampleSummary();

    this.bootPromise = (async () => {
      let localMap = {};
      let isCleanV2Pack = false;
      try {
        const mRes = await fetch('/samples/drums/manifest.json');
        const ct = mRes.headers?.get('content-type') || '';
        if (mRes.ok && !ct.includes('text/html')) {
          const mJson = await mRes.json();
          isCleanV2Pack = String(mJson?.version || '').includes('v2');
          if (mJson && typeof mJson.drums === 'object') localMap = mJson.drums;
        }
      } catch (_) {}

      await Promise.all(
        Object.entries(SAMPLE_SOURCES).map(async ([pieceId, defaultUrls]) => {
          if (!force && this.buffers[pieceId]) return;

          // ★ 구버전 v1(.bat)에서 생성된 징 소리 WAV 파일이 PC에 남아있으면 자동 격리!
          //   (실사 MP3 6종은 유지하고, 8종 심벌/페달은 v2 Clean DSP 또는 v2 새 WAV만 사용!)
          if (!isCleanV2Pack && V1_STALE_SYNTH_KEYS.has(pieceId)) {
            return;
          }

          const urls = localMap[pieceId]
            ? [localMap[pieceId], ...defaultUrls.filter((u) => u !== localMap[pieceId])]
            : defaultUrls;

          for (const url of urls) {
            if (!isCleanV2Pack && url.startsWith('/samples/') && url.endsWith('.wav') && V1_STALE_SYNTH_KEYS.has(pieceId)) {
              continue;
            }
            try {
              const res = await fetch(url);
              if (!res.ok) continue;
              const ct = res.headers?.get('content-type') || '';
              if (ct.includes('text/html')) continue;
              const ab = await res.arrayBuffer();
              if (!ab || ab.byteLength < 256) continue;
              const decoded = await ctx.decodeAudioData(ab.slice(0));
              this.buffers[pieceId] = decoded;
              this.bufferOrigins[pieceId] = url.startsWith('/samples/') ? 'local' : 'cdn';
              break;
            } catch (_) {}
          }
        })
      );
      this.emitStatus();
      return this.getSampleSummary();
    })();

    return this.bootPromise;
  }

  _matchFilenameToPiece(name) {
    const n = String(name || '').toLowerCase();
    if (/pedal|페달|foot|hhp/.test(n)) return 'hhp';
    if (/open|오픈|hho/.test(n)) return 'hho';
    if (/hihat|hi-hat|hat|하이햇|hhc/.test(n)) return 'hhc';
    if (/bell|벨/.test(n)) return 'rideBell';
    if (/ride|라이드/.test(n)) return 'ride';
    if (/crash.*2|crash.*r|크래시.*r|크래쉬.*r/.test(n)) return 'crashR';
    if (/crash|크래시|크래쉬/.test(n)) return 'crashL';
    if (/rim|stick|림샷|크로스/.test(n)) return 'rim';
    if (/clap|클랩|splash/.test(n)) return 'clap';
    if (/snare|스네어/.test(n)) return 'snare';
    if (/kick|bass|킥|베이스/.test(n)) return 'kick';
    if (/tom.*1|tom.*h|하이탐/.test(n)) return 'tomH';
    if (/tom.*2|tom.*m|미드탐|미들탐/.test(n)) return 'tomM';
    if (/tom.*3|tom.*l|tom.*f|로우탐|플로어/.test(n)) return 'tomF';
    return null;
  }

  async loadCustomFiles(fileList) {
    const ctx = this.ensure();
    if (!ctx || !fileList) return 0;
    let count = 0;
    const order = ACOUSTIC_DRUM_PIECES.map((p) => p.id);
    for (const file of Array.from(fileList)) {
      try {
        const ab = await file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(ab);
        const matched = this._matchFilenameToPiece(file.name) || order[count % order.length];
        this.buffers[matched] = decoded;
        this.bufferOrigins[matched] = 'custom';
        count++;
      } catch (_) {}
    }
    this.emitStatus();
    return count;
  }

  _chokeOpenHiHat(t) {
    if (!this.activeOpenHatVoices.length) return;
    this.activeOpenHatVoices.forEach((v) => {
      try {
        v.gain.gain.cancelScheduledValues(t);
        v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value || 0.25), t);
        v.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
        v.stopNodes.forEach((nd) => {
          try { nd.stop(t + 0.032); } catch (_) {}
        });
      } catch (_) {}
    });
    this.activeOpenHatVoices = [];
  }

  _connectToStereoBus(node, panVal = 0) {
    const ctx = this.ctx;
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.8, Math.min(0.8, panVal));
      node.connect(p);
      p.connect(this.drumBus);
      return p;
    }
    node.connect(this.drumBus);
    return node;
  }

  hit(rawPiece, opts = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const piece = normalizeDrumPieceId(rawPiece);
    const mix = this.pieceMix[piece] || { vol: 1.0, mute: false };
    if (mix.mute) return;

    const { vol = 0.90, punch = 0.68, pitch = 0, when = 0 } = opts;
    const t = Math.max(ctx.currentTime, when || ctx.currentTime);
    const effVol = Math.max(0.04, Math.min(1.25, vol * (mix.vol ?? 1.0)));

    const rrJitter = 1 + (Math.random() - 0.5) * 0.016;
    const pMult = Math.pow(2, pitch / 12) * rrJitter;
    const meta = ACOUSTIC_DRUM_PIECES.find((p) => p.id === piece);
    const panVal = meta ? meta.pan : 0;

    if (piece === 'hhc' || piece === 'hhp') {
      this._chokeOpenHiHat(t);
    }

    // [1순위] 실사 스튜디오 녹음 샘플 재생
    const buf = this.buffers[piece];
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(pMult, t);

      const eq = ctx.createBiquadFilter();
      if (piece === 'kick') {
        eq.type = 'lowshelf';
        eq.frequency.value = 95;
        eq.gain.value = (punch - 0.5) * 7.0;
      } else if (piece === 'snare' || piece === 'rim') {
        eq.type = 'peaking';
        eq.frequency.value = 2600;
        eq.Q.value = 1.0;
        eq.gain.value = (punch - 0.5) * 6.0;
      } else {
        eq.type = 'highshelf';
        eq.frequency.value = 4800;
        eq.gain.value = (punch - 0.5) * 4.5;
      }

      const g = ctx.createGain();
      g.gain.setValueAtTime(effVol * 1.0, t);
      src.connect(eq);
      eq.connect(g);
      this._connectToStereoBus(g, panVal);
      src.start(t);

      if (piece === 'hho') {
        this.activeOpenHatVoices.push({ gain: g, stopNodes: [src], endAt: t + buf.duration });
      }
      return;
    }

    // [2순위] v2 청정 어쿠스틱 물리 DSP (징/금속 울림 0% · 자연스러운 3밴드 심벌!)
    this._synthAcousticPiece(piece, t, effVol, punch, pMult, panVal);
  }

  _playFilteredNoiseBand(t, dur, filterType, freq, qVal, gainVal, panVal, attackSec = 0.002, outTarget = null) {
    const ctx = this.ctx;
    const ns = ctx.createBufferSource();
    ns.buffer = this.noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.value = freq;
    if (qVal) flt.Q.value = qVal;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + attackSec);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    ns.connect(flt);
    flt.connect(g);
    if (outTarget) g.connect(outTarget);
    else this._connectToStereoBus(g, panVal);
    ns.start(t, Math.random() * 0.4, dur + 0.04);
    return { ns, g };
  }

  _synthAcousticPiece(piece, t, vel, punch, pMult, panVal) {
    const ctx = this.ctx;

    if (piece === 'kick') {
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime((125 + punch * 30) * pMult, t);
      sub.frequency.exponentialRampToValueAtTime(48 * pMult, t + 0.06);
      sub.frequency.exponentialRampToValueAtTime(38 * pMult, t + 0.24);
      subG.gain.setValueAtTime(vel * 0.98, t);
      subG.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      sub.connect(subG);
      this._connectToStereoBus(subG, panVal);
      sub.start(t); sub.stop(t + 0.30);
      this._playFilteredNoiseBand(t, 0.018, 'bandpass', 1900 + punch * 800, 1.4, vel * (0.20 + punch * 0.18), panVal, 0.001);
      return;
    }

    if (piece === 'snare') {
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(195 * pMult, t);
      body.frequency.exponentialRampToValueAtTime(132 * pMult, t + 0.065);
      bg.gain.setValueAtTime(vel * 0.52, t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      body.connect(bg);
      this._connectToStereoBus(bg, panVal);
      body.start(t); body.stop(t + 0.13);

      this._playFilteredNoiseBand(t, 0.17, 'bandpass', 2400 + punch * 700, 0.85, vel * (0.58 + punch * 0.20), panVal, 0.001);
      this._playFilteredNoiseBand(t, 0.09, 'highpass', 5200, 0.7, vel * 0.24, panVal, 0.001);
      return;
    }

    if (piece === 'rim') {
      // 따뜻한 우드 크로스스틱 (발라드 림샷)
      const o1 = ctx.createOscillator();
      const g = ctx.createGain();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(860 * pMult, t);
      o1.frequency.exponentialRampToValueAtTime(620 * pMult, t + 0.022);
      g.gain.setValueAtTime(vel * 0.52, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
      o1.connect(g);
      this._connectToStereoBus(g, panVal);
      o1.start(t); o1.stop(t + 0.04);
      this._playFilteredNoiseBand(t, 0.028, 'bandpass', 2500, 2.2, vel * 0.42, panVal, 0.001);
      return;
    }

    if (piece === 'clap') {
      [0, 0.010, 0.020, 0.030].forEach((off, idx) => {
        const dur = idx === 3 ? 0.14 : 0.024;
        const gv = vel * (idx === 3 ? 0.44 : 0.28);
        this._playFilteredNoiseBand(t + off, dur, 'bandpass', 1450 + idx * 180, 1.3, gv, panVal + (idx - 1.5) * 0.08, 0.001);
      });
      return;
    }

    if (piece === 'tomH' || piece === 'tomM' || piece === 'tomF') {
      const baseF = piece === 'tomH' ? 195 : piece === 'tomM' ? 142 : 94;
      const decay = piece === 'tomH' ? 0.26 : piece === 'tomM' ? 0.32 : 0.42;
      const o1 = ctx.createOscillator();
      const g = ctx.createGain();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(baseF * 1.38 * pMult, t);
      o1.frequency.exponentialRampToValueAtTime(baseF * 0.80 * pMult, t + decay * 0.6);
      g.gain.setValueAtTime(vel * 0.80, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o1.connect(g);
      this._connectToStereoBus(g, panVal);
      o1.start(t); o1.stop(t + decay + 0.03);
      this._playFilteredNoiseBand(t, 0.024, 'bandpass', baseF * 6, 1.4, vel * 0.18, panVal, 0.001);
      return;
    }

    // ★ v2 청정 3밴드 필터드 노이즈 심벌 & 하이햇 (저중역 징/금속 발진기 100% 제거!)
    if (piece === 'hhc') {
      this._playFilteredNoiseBand(t, 0.062, 'highpass', 7800, 0.7, vel * 0.32, panVal, 0.001);
      this._playFilteredNoiseBand(t, 0.014, 'bandpass', 5400, 1.5, vel * 0.16, panVal, 0.001);
      return;
    }

    if (piece === 'hhp') {
      // 발로 밟는 깔끔한 "칙" 하이햇 페달
      this._playFilteredNoiseBand(t, 0.052, 'bandpass', 6200, 1.2, vel * 0.30, panVal, 0.001);
      this._playFilteredNoiseBand(t, 0.025, 'highpass', 8400, 0.7, vel * 0.16, panVal, 0.001);
      return;
    }

    if (piece === 'hho') {
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(1.0, t);
      this._connectToStereoBus(bus, panVal);
      const b1 = this._playFilteredNoiseBand(t, 0.48, 'bandpass', 7600, 0.9, vel * 0.34, panVal, 0.004, bus);
      const b2 = this._playFilteredNoiseBand(t, 0.34, 'highpass', 9600, 0.7, vel * 0.22, panVal, 0.003, bus);
      this.activeOpenHatVoices.push({ gain: bus, stopNodes: [b1.ns, b2.ns], endAt: t + 0.52 });
      return;
    }

    if (piece === 'crashL' || piece === 'crashR') {
      const isR = piece === 'crashR';
      const dur = isR ? 1.45 : 1.65;
      // 3밴드 실사 브론즈 크래쉬 워시 (0~2.5kHz 징 대역 0%!)
      this._playFilteredNoiseBand(t, dur, 'bandpass', isR ? 4900 : 4200, 1.0, vel * 0.34, panVal, 0.005);
      this._playFilteredNoiseBand(t, dur * 0.76, 'bandpass', isR ? 8200 : 7200, 0.95, vel * 0.42, panVal, 0.003);
      this._playFilteredNoiseBand(t, dur * 0.50, 'highpass', 9800, 0.7, vel * 0.26, panVal, 0.002);
      // 스틱 초기 어택
      this._playFilteredNoiseBand(t, 0.022, 'bandpass', 5800, 1.8, vel * 0.24, panVal, 0.001);
      return;
    }

    if (piece === 'ride') {
      // 라이드 심벌: 선명한 스틱 팁 "팅" + 부드러운 고역 워시
      this._playFilteredNoiseBand(t, 0.032, 'bandpass', 5600, 2.8, vel * 0.34, panVal, 0.001);
      this._playFilteredNoiseBand(t, 0.85, 'bandpass', 6400, 1.2, vel * 0.22, panVal, 0.004);
      this._playFilteredNoiseBand(t, 0.52, 'highpass', 9200, 0.7, vel * 0.16, panVal, 0.002);
      // 은은한 고역 팁 배음 (짧게 0.18초만 감쇠)
      const tip = ctx.createOscillator();
      const tg = ctx.createGain();
      tip.type = 'sine';
      tip.frequency.setValueAtTime(3420 * pMult, t);
      tg.gain.setValueAtTime(vel * 0.065, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      tip.connect(tg);
      this._connectToStereoBus(tg, panVal);
      tip.start(t); tip.stop(t + 0.20);
      return;
    }

    if (piece === 'rideBell') {
      // 라이드 벨: 맑고 짧은 벨 핑 + 고역 워시
      this._playFilteredNoiseBand(t, 0.024, 'bandpass', 5800, 2.4, vel * 0.28, panVal, 0.001);
      this._playFilteredNoiseBand(t, 0.65, 'highpass', 6800, 0.7, vel * 0.18, panVal, 0.003);
      [2720, 4040].forEach((hz, idx) => {
        const b = ctx.createOscillator();
        const bg = ctx.createGain();
        b.type = 'sine';
        b.frequency.setValueAtTime(hz * pMult, t);
        bg.gain.setValueAtTime(vel * (idx === 0 ? 0.16 : 0.08), t);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + (idx === 0 ? 0.36 : 0.22));
        b.connect(bg);
        this._connectToStereoBus(bg, panVal);
        b.start(t); b.stop(t + 0.40);
      });
    }
  }

  playQuickFill(kind, bpm = 72, opts = {}, onHitVisual = null) {
    const stepMs = Math.round((60 / Math.max(48, bpm) / 4) * 1000);
    const fire = (piece, vol, delayMs) => {
      setTimeout(() => {
        this.hit(piece, { ...opts, vol });
        if (typeof onHitVisual === 'function') onHitVisual(piece);
      }, delayMs);
    };

    if (kind === 'rlr_roll') {
      const seq = ['snare', 'snare', 'tomH', 'tomH', 'tomM', 'tomM', 'tomF', 'tomF'];
      seq.forEach((p, i) => fire(p, 0.74 + i * 0.03, i * stepMs));
      fire('kick', 0.96, seq.length * stepMs);
      fire('crashL', 0.86, seq.length * stepMs);
    } else if (kind === 'worship_buildup') {
      for (let i = 0; i < 8; i++) {
        const ms = i * stepMs * 2;
        fire('kick', 0.56 + i * 0.055, ms);
        fire('tomF', 0.50 + i * 0.06, ms);
        if (i >= 4) fire('snare', 0.42 + (i - 4) * 0.14, ms);
        if (i === 7) {
          fire('crashL', 0.88, ms + stepMs);
          fire('crashR', 0.80, ms + stepMs);
        }
      }
    } else if (kind === 'crash_stop') {
      fire('kick', 0.98, 0);
      fire('crashL', 0.88, 0);
      fire('crashR', 0.78, 12);
    } else if (kind === 'tom_cascade') {
      const seq = ['snare', 'tomH', 'tomH', 'tomM', 'tomM', 'tomF', 'tomF', 'kick'];
      seq.forEach((p, i) => fire(p, 0.78 + i * 0.025, i * stepMs));
      fire('crashR', 0.86, seq.length * stepMs);
      fire('kick', 0.94, seq.length * stepMs);
    } else if (kind === 'triplet_fill') {
      const tripMs = Math.round((60 / Math.max(48, bpm) / 3) * 1000);
      const seq = ['snare', 'tomH', 'kick', 'tomM', 'tomF', 'kick'];
      seq.forEach((p, i) => fire(p, 0.82 + i * 0.02, i * tripMs));
      fire('crashL', 0.88, seq.length * tripMs);
      fire('kick', 0.96, seq.length * tripMs);
    } else if (kind === 'ballad_rim_break') {
      fire('rim', 0.76, 0);
      fire('hhp', 0.68, stepMs * 2);
      fire('rim', 0.82, stepMs * 4);
      fire('tomH', 0.70, stepMs * 6);
      fire('tomM', 0.74, stepMs * 7);
      fire('rideBell', 0.82, stepMs * 8);
      fire('kick', 0.88, stepMs * 8);
    }
  }
}

export const haesungRealDrums = new HaesungRealAcousticDrumEngine();

const STAFF_NOTES = [
  { id: 'crashL', staffId: 'crash', x: 105, y: 26, shape: 'x_circle', stemDir: 'up', label: '크래쉬', labelY: 14, color: '#FACC15' },
  { id: 'hhc', staffId: 'hihat', x: 195, y: 36, shape: 'x', stemDir: 'up', label: '하이햇', labelY: 14, color: '#FBBF24' },
  { id: 'ride', staffId: 'ride', x: 285, y: 44, shape: 'star', stemDir: 'up', label: '라이드', labelY: 14, color: '#FDE047' },
  { id: 'hhp', staffId: 'hhp', x: 240, y: 112, shape: 'x', stemDir: 'down', label: '하이햇페달', labelY: 136, color: '#D97706' },
  { id: 'kick', staffId: 'kick', x: 375, y: 94, shape: 'oval', stemDir: 'down', label: '킥·베이스', labelY: 136, color: '#38BDF8' },
  { id: 'snare', staffId: 'snare', x: 470, y: 66, shape: 'oval', stemDir: 'up', label: '스네어', labelY: 14, color: '#F43F5E' },
  { id: 'tomH', staffId: 'tom1', x: 560, y: 52, shape: 'oval_red', stemDir: 'up', label: '탐1', labelY: 14, color: '#F97316' },
  { id: 'tomM', staffId: 'tom2', x: 645, y: 60, shape: 'oval_red', stemDir: 'up', label: '탐2', labelY: 14, color: '#EA580C' },
  { id: 'tomF', staffId: 'tom3', x: 730, y: 80, shape: 'oval_red', stemDir: 'up', label: '탐3', labelY: 14, color: '#DC2626' }
];

export function InteractiveDrumNotationStaff({ hitFlash = {}, onHitPiece, compact = false }) {
  const activeStaffIds = new Set();
  Object.keys(hitFlash || {}).forEach((pid) => {
    if (!hitFlash[pid]) return;
    const norm = normalizeDrumPieceId(pid);
    const meta = ACOUSTIC_DRUM_PIECES.find((p) => p.id === norm);
    if (meta?.staffId) activeStaffIds.add(meta.staffId);
  });

  return (
    <div className={`rounded-xl bg-[#0B0E15] border border-white/10 ${compact ? 'px-2 py-1.5' : 'px-3 py-2.5'} select-none`}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[10px] font-mono font-black tracking-wider text-amber-300">
          LIVE DRUM NOTATION · 5선 드럼 악보 (악보 음표 클릭 연주 가능)
        </span>
        <span className="text-[9.5px] text-slate-400 hidden sm:inline">
          드럼을 치면 해당 음표 위치가 실시간으로 빛납니다
        </span>
      </div>
      <svg viewBox="0 0 800 146" className={`w-full ${compact ? 'max-h-[96px]' : 'max-h-[126px]'} h-auto`}>
        {[44, 58, 72, 86, 100].map((y) => (
          <line key={y} x1="22" y1={y} x2="778" y2={y} stroke="rgba(226,232,240,0.34)" strokeWidth="1.4" />
        ))}
        <line x1="22" y1="44" x2="22" y2="100" stroke="rgba(226,232,240,0.65)" strokeWidth="2.2" />
        <rect x="34" y="57" width="4.5" height="28" rx="1" fill="#E2E8F0" />
        <rect x="43" y="57" width="4.5" height="28" rx="1" fill="#E2E8F0" />
        <line x1="778" y1="44" x2="778" y2="100" stroke="rgba(226,232,240,0.65)" strokeWidth="2.2" />
        <line x1="88" y1="26" x2="122" y2="26" stroke="rgba(226,232,240,0.45)" strokeWidth="1.5" />

        {STAFF_NOTES.map((n) => {
          const isLit = activeStaffIds.has(n.staffId);
          const strokeCol = isLit ? n.color : (n.shape === 'oval_red' ? '#EF4444' : '#F8FAFC');
          const fillCol = isLit ? n.color : (n.shape === 'oval_red' ? '#EF4444' : '#F8FAFC');
          return (
            <g key={n.id} onPointerDown={(e) => { e.preventDefault(); onHitPiece?.(n.id); }} style={{ cursor: 'pointer' }}>
              <rect x={n.x - 28} y="4" width="56" height="138" fill="transparent" />
              {isLit && <circle cx={n.x} cy={n.y} r="17" fill={n.color} opacity="0.28" />}
              {n.stemDir === 'up' ? (
                <line x1={n.x + 8} y1={n.y} x2={n.x + 8} y2={Math.max(18, n.y - 34)} stroke={strokeCol} strokeWidth={isLit ? '3' : '2.1'} />
              ) : (
                <line x1={n.x - 8} y1={n.y} x2={n.x - 8} y2={Math.min(124, n.y + 28)} stroke={strokeCol} strokeWidth={isLit ? '3' : '2.1'} />
              )}
              {n.shape === 'x_circle' && (
                <>
                  <circle cx={n.x} cy={n.y} r="9" fill="none" stroke={strokeCol} strokeWidth={isLit ? '2.8' : '2'} />
                  <line x1={n.x - 6} y1={n.y - 6} x2={n.x + 6} y2={n.y + 6} stroke={strokeCol} strokeWidth="2.2" />
                  <line x1={n.x + 6} y1={n.y - 6} x2={n.x - 6} y2={n.y + 6} stroke={strokeCol} strokeWidth="2.2" />
                </>
              )}
              {n.shape === 'x' && (
                <>
                  <line x1={n.x - 7} y1={n.y - 6} x2={n.x + 7} y2={n.y + 6} stroke={strokeCol} strokeWidth={isLit ? '3' : '2.2'} />
                  <line x1={n.x + 7} y1={n.y - 6} x2={n.x - 7} y2={n.y + 6} stroke={strokeCol} strokeWidth={isLit ? '3' : '2.2'} />
                </>
              )}
              {n.shape === 'star' && (
                <>
                  <line x1={n.x - 7} y1={n.y - 6} x2={n.x + 7} y2={n.y + 6} stroke={strokeCol} strokeWidth="2.2" />
                  <line x1={n.x + 7} y1={n.y - 6} x2={n.x - 7} y2={n.y + 6} stroke={strokeCol} strokeWidth="2.2" />
                  <line x1={n.x - 9} y1={n.y} x2={n.x + 9} y2={n.y} stroke={strokeCol} strokeWidth="2.2" />
                </>
              )}
              {(n.shape === 'oval' || n.shape === 'oval_red') && (
                <ellipse cx={n.x} cy={n.y} rx="9.2" ry="6.4" transform={`rotate(-18 ${n.x} ${n.y})`} fill={fillCol} />
              )}
              <text x={n.x} y={n.labelY} textAnchor="middle" fontSize={isLit ? '12.5' : '11'} fontWeight="900" fill={isLit ? n.color : '#CBD5E1'} style={{ pointerEvents: 'none' }}>
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
