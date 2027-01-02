// src/components/HaesungVjAudioEngine.js
// 해성VJ 초고퀄리티 WebAudio 드럼킷 · 기타 코드/아르페지오/크레센도 · 실악기 마이크 콜라보 · 스테레오 WAV 녹음 엔진

const KEY_BASE_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Key 기준 다이아토닉 워십 6코드 (I, V, vi7, IVadd9, ii7, iii7) 5~6현 실제 기타 보이싱
export function getWorshipGuitarChords(keyName = 'G') {
  const shift = KEY_BASE_SEMI[keyName] ?? 7;
  const rootMidi = 48 + shift; // C3 ~ B3
  const norm = (m) => (m > 55 ? m - 12 : m);
  const r = norm(rootMidi);
  const noteNames = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const nAt = (semi) => noteNames[(semi % 12 + 12) % 12];

  return [
    { id: 'I', degree: 'I', label: `${nAt(shift)}`, freqs: [r, r + 7, r + 12, r + 16, r + 19].map(midiToFreq) },
    { id: 'V', degree: 'V', label: `${nAt(shift + 7)}`, freqs: [r + 7, r + 14, r + 19, r + 23, r + 26].map(midiToFreq) },
    { id: 'vi', degree: 'vi7', label: `${nAt(shift + 9)}m7`, freqs: [r + 9, r + 16, r + 19, r + 24, r + 28].map(midiToFreq) },
    { id: 'IV', degree: 'IV2', label: `${nAt(shift + 5)}2`, freqs: [r + 5, r + 12, r + 17, r + 19, r + 24].map(midiToFreq) },
    { id: 'ii', degree: 'ii7', label: `${nAt(shift + 2)}m7`, freqs: [r + 2, r + 9, r + 12, r + 17, r + 21].map(midiToFreq) },
    { id: 'iii', degree: 'iii7', label: `${nAt(shift + 4)}m7`, freqs: [r + 4, r + 11, r + 14, r + 19, r + 23].map(midiToFreq) }
  ];
}

function encodeWavFromFloat32(left, right, sampleRate) {
  const len = left.length;
  const buf = new ArrayBuffer(44 + len * 4);
  const view = new DataView(buf);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + len * 4, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, len * 4, true);
  let pos = 44;
  for (let i = 0; i < len; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(pos, l < 0 ? l * 0x8000 : l * 0x7fff, true); pos += 2;
    view.setInt16(pos, r < 0 ? r * 0x8000 : r * 0x7fff, true); pos += 2;
  }
  return new Blob([buf], { type: 'audio/wav' });
}

class HaesungVjAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbSend = null;
    this.sampleBuffers = new Map();
    this.guitarBuffers = new Map();
    this.micStream = null;
    this.micGain = null;
    this.recording = false;
    this.recLeft = [];
    this.recRight = [];
    this.recNode = null;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.88;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.18;

      // 워십 홀 공간감 리버브 버스
      const delayL = this.ctx.createDelay(1.0);
      const delayR = this.ctx.createDelay(1.0);
      delayL.delayTime.value = 0.037;
      delayR.delayTime.value = 0.053;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.28;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.24;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3800;

      this.reverbSend = wet;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this.masterGain.connect(delayL);
      delayL.connect(lp);
      lp.connect(delayR);
      delayR.connect(fb);
      fb.connect(delayL);
      delayR.connect(wet);
      wet.connect(this.compressor);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async loadLocalStudioPack() {
    const ctx = this.ensureContext();
    if (!ctx) return { drums: 0, guitar: 0 };
    let dCnt = 0;
    let gCnt = 0;
    const staleV1Keys = new Set(['openhat', 'hho', 'hhp', 'rim', 'clap', 'crash', 'crashL', 'crash_r', 'crashR', 'ride', 'ride_bell', 'rideBell']);
    const manifests = ['/samples/drums/manifest.json', '/samples/haesung/manifest.json'];
    for (const mUrl of manifests) {
      try {
        const res = await fetch(mUrl);
        const ct = res.headers?.get('content-type') || '';
        if (!res.ok || ct.includes('text/html')) continue;
        const man = await res.json();
        const isV2Clean = String(man?.version || '').includes('v2');
        for (const [k, url] of Object.entries(man.drums || {})) {
          if (this.sampleBuffers.has(k)) continue;
          if (!isV2Clean && staleV1Keys.has(k) && String(url).endsWith('.wav')) continue;
          try {
            const r = await fetch(url);
            const rct = r.headers?.get('content-type') || '';
            if (!r.ok || rct.includes('text/html')) continue;
            const ab = await r.arrayBuffer();
            if (ab.byteLength < 256) continue;
            const dec = await ctx.decodeAudioData(ab);
            this.sampleBuffers.set(k, dec);
            dCnt++;
          } catch (_) {}
        }
        for (const [k, url] of Object.entries(man.guitar || {})) {
          if (this.guitarBuffers.has(k)) continue;
          try {
            const r = await fetch(url);
            if (!r.ok) continue;
            const ab = await r.arrayBuffer();
            if (ab.byteLength < 256) continue;
            this.guitarBuffers.set(k, await ctx.decodeAudioData(ab));
            gCnt++;
          } catch (_) {}
        }
      } catch (_) {}
    }

    // Tone.js 실사 어쿠스틱 드럼 CDN 자동 폴백 (로컬 파일이 아직 없을 때 즉시 실사 음질 확보!)
    const cdnFallback = {
      kick: 'https://tonejs.github.io/audio/drum-samples/acoustic-kit/kick.mp3',
      snare: 'https://tonejs.github.io/audio/drum-samples/acoustic-kit/snare.mp3',
      hihat: 'https://tonejs.github.io/audio/drum-samples/acoustic-kit/hihat.mp3',
      tom_h: 'https://tonejs.github.io/audio/drum-samples/acoustic-kit/tom1.mp3',
      tom_m: 'https://tonejs.github.io/audio/drum-samples/acoustic-kit/tom2.mp3',
      tom_l: 'https://tonejs.github.io/audio/drum-samples/acoustic-kit/tom3.mp3'
    };
    await Promise.all(
      Object.entries(cdnFallback).map(async ([k, url]) => {
        if (this.sampleBuffers.has(k)) return;
        try {
          const r = await fetch(url);
          if (!r.ok) return;
          const ab = await r.arrayBuffer();
          if (ab.byteLength < 256) return;
          this.sampleBuffers.set(k, await ctx.decodeAudioData(ab));
          dCnt++;
        } catch (_) {}
      })
    );
    return { drums: this.sampleBuffers.size, guitar: gCnt };
  }

  async loadSampleFiles(fileList) {
    const ctx = this.ensureContext();
    if (!ctx || !fileList) return 0;
    let loaded = 0;
    const keys = ['kick', 'snare', 'hihat', 'openhat', 'tom_h', 'tom_m', 'tom_l', 'crash', 'ride', 'rim', 'clap'];
    for (const file of Array.from(fileList)) {
      try {
        const ab = await file.arrayBuffer();
        const audioBuf = await ctx.decodeAudioData(ab);
        const lower = file.name.toLowerCase();
        if (lower.includes('guitar')) {
          const gKey = file.name.replace(/^guitar_/i, '').replace(/\.[^.]+$/, '');
          this.guitarBuffers.set(gKey, audioBuf);
        } else {
          const matched = keys.find((k) => lower.includes(k)) || keys[loaded % keys.length];
          this.sampleBuffers.set(matched, audioBuf);
        }
        loaded++;
      } catch (_) {}
    }
    return loaded;
  }

  _noiseBuffer(durationSec = 0.4) {
    const ctx = this.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    return buf;
  }

  playDrum(padId = 'kick', velocity = 0.88, punchPct = 68, delaySec = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + Math.max(0, delaySec);
    const vel = Math.max(0.05, Math.min(1.25, velocity));
    const punch = Math.max(0.3, Math.min(1.4, punchPct / 68));

    const aliasMap = {
      hhc: 'hihat', hho: 'openhat', hhp: 'hhp', hh_pedal: 'hhp',
      tomH: 'tom_h', tomM: 'tom_m', tomF: 'tom_l',
      crashL: 'crash', crashR: 'crash_r', rideBell: 'ride_bell'
    };
    const key = aliasMap[padId] || padId;

    // 하이햇 초크: 클로즈햇 또는 하이햇 페달 시 오픈햇 잔향 즉시 컷
    if ((key === 'hihat' || key === 'hhp') && this._openHatGain) {
      try {
        this._openHatGain.gain.cancelScheduledValues(now);
        this._openHatGain.gain.setValueAtTime(Math.max(0.0001, this._openHatGain.gain.value || 0.2), now);
        this._openHatGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
      } catch (_) {}
      this._openHatGain = null;
    }

    const sample = this.sampleBuffers.get(key) || this.sampleBuffers.get(padId);
    if (sample) {
      const src = ctx.createBufferSource();
      src.buffer = sample;
      src.playbackRate.setValueAtTime(1 + (Math.random() - 0.5) * 0.02, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vel * 0.98, now);
      src.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      if (key === 'openhat') this._openHatGain = g;
      return;
    }

    // 스튜디오급 다층 물리 어쿠스틱 DSP (14피스 완비)
    if (key === 'kick') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(158 * punch, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      g.gain.setValueAtTime(1.12 * vel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(g); g.connect(this.masterGain);
      osc.start(now); osc.stop(now + 0.44);

      const clk = ctx.createBufferSource();
      clk.buffer = this._noiseBuffer(0.03);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2800;
      const cg = ctx.createGain(); cg.gain.setValueAtTime(0.32 * vel * punch, now); cg.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
      clk.connect(bp); bp.connect(cg); cg.connect(this.masterGain);
      clk.start(now); clk.stop(now + 0.03);
    } else if (key === 'snare') {
      const noise = ctx.createBufferSource();
      noise.buffer = this._noiseBuffer(0.28);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1150;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.76 * vel * punch, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      noise.connect(hp); hp.connect(ng); ng.connect(this.masterGain);
      noise.start(now); noise.stop(now + 0.27);

      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, now);
      body.frequency.exponentialRampToValueAtTime(115, now + 0.085);
      bg.gain.setValueAtTime(0.62 * vel, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      body.connect(bg); bg.connect(this.masterGain);
      body.start(now); body.stop(now + 0.15);
    } else if (key === 'rim' || key === 'clap') {
      const noise = ctx.createBufferSource();
      noise.buffer = this._noiseBuffer(0.14);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = key === 'rim' ? 2550 : 1580;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.72 * vel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (key === 'rim' ? 0.065 : 0.13));
      noise.connect(bp); bp.connect(g); g.connect(this.masterGain);
      noise.start(now); noise.stop(now + 0.14);
    } else if (key === 'hihat' || key === 'openhat' || key === 'hhp') {
      const dur = key === 'openhat' ? 0.62 : 0.085;
      const noise = ctx.createBufferSource();
      noise.buffer = this._noiseBuffer(dur);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = key === 'openhat' ? 5400 : key === 'hhp' ? 4600 : 7200;
      const g = ctx.createGain();
      g.gain.setValueAtTime((key === 'openhat' ? 0.44 : 0.34) * vel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.94);
      noise.connect(hp); hp.connect(g); g.connect(this.masterGain);
      noise.start(now); noise.stop(now + dur);
      if (key === 'openhat') this._openHatGain = g;
    } else if (key === 'crash' || key === 'crash_r' || key === 'ride' || key === 'ride_bell') {
      const isCrash = key === 'crash' || key === 'crash_r';
      const dur = isCrash ? 1.55 : 0.95;
      // 2밴드 청정 심벌 워시 (징/저중역 울림 제거!)
      const n1 = ctx.createBufferSource();
      n1.buffer = this._noiseBuffer(dur);
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass'; bp1.frequency.value = key === 'crash' ? 4800 : key === 'crash_r' ? 5600 : 6200; bp1.Q.value = 1.0;
      const g1 = ctx.createGain();
      g1.gain.setValueAtTime((isCrash ? 0.42 : 0.28) * vel, now);
      g1.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.95);
      n1.connect(bp1); bp1.connect(g1); g1.connect(this.masterGain);
      n1.start(now); n1.stop(now + dur);

      const n2 = ctx.createBufferSource();
      n2.buffer = this._noiseBuffer(dur * 0.65);
      const hp2 = ctx.createBiquadFilter();
      hp2.type = 'highpass'; hp2.frequency.value = 8400;
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime((isCrash ? 0.30 : 0.22) * vel, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.62);
      n2.connect(hp2); hp2.connect(g2); g2.connect(this.masterGain);
      n2.start(now); n2.stop(now + dur * 0.65);

      if (key === 'ride_bell') {
        const bell = ctx.createOscillator();
        const bg = ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(2820, now);
        bg.gain.setValueAtTime(vel * 0.16, now);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        bell.connect(bg); bg.connect(this.masterGain);
        bell.start(now); bell.stop(now + 0.38);
      }
    } else {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const startF = key === 'tom_h' ? 222 : key === 'tom_m' ? 156 : 98;
      osc.frequency.setValueAtTime(startF * 1.45, now);
      osc.frequency.exponentialRampToValueAtTime(startF * 0.78, now + 0.28);
      g.gain.setValueAtTime(0.82 * vel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(g); g.connect(this.masterGain);
      osc.start(now); osc.stop(now + 0.40);
    }
  }

  // 워십 퀵 필인 3종: RLR 16비트 탐 롤 / 워십 크레센도 빌드업 / 크래시 스톱!
  playDrumFill(kind = 'tom_roll', bpm = 72, punchPct = 68) {
    const step = 60 / Math.max(40, bpm) / 4; // 16분음표
    if (kind === 'tom_roll') {
      const seq = ['snare', 'snare', 'tom_h', 'tom_h', 'tom_m', 'tom_m', 'tom_l', 'tom_l'];
      seq.forEach((p, i) => this.playDrum(p, 0.72 + i * 0.04, punchPct, i * step));
      this.playDrum('kick', 1.0, punchPct, seq.length * step);
      this.playDrum('crash', 1.0, punchPct, seq.length * step);
    } else if (kind === 'crescendo') {
      for (let i = 0; i < 16; i++) {
        const v = 0.22 + (i / 15) * 0.82;
        this.playDrum('snare', v, punchPct, i * step);
        if (i % 2 === 0) this.playDrum('tom_l', v * 0.85, punchPct, i * step);
        if (i % 4 === 0) this.playDrum('kick', v * 0.9, punchPct, i * step);
      }
      this.playDrum('kick', 1.1, punchPct, 16 * step);
      this.playDrum('crash', 1.05, punchPct, 16 * step);
    } else {
      this.playDrum('kick', 1.1, punchPct, 0);
      this.playDrum('snare', 0.95, punchPct, 0);
      this.playDrum('crash', 1.05, punchPct, 0);
    }
  }

  // 고퀄리티 기타 코드: 아르페지오 / 스트럼 / 핑거피킹 / 워십 크레센도 스웰
  playGuitarChord(chordObj, mode = 'strum', velocity = 0.8) {
    const ctx = this.ensureContext();
    if (!ctx || !chordObj) return;
    const now = ctx.currentTime;
    const vel = Math.max(0.1, Math.min(1.1, velocity));

    // 로드된 실제 기타 WAV 샘플이 있으면 우선 재생
    const sampleKey = mode === 'crescendo' ? `${chordObj.label}_swell` : chordObj.label;
    const sampleBuf = this.guitarBuffers.get(sampleKey) || (mode !== 'crescendo' ? this.guitarBuffers.get(chordObj.label) : null);
    if (sampleBuf && (mode === 'strum' || mode === 'crescendo')) {
      const src = ctx.createBufferSource();
      src.buffer = sampleBuf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vel * 0.92, now);
      src.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      return;
    }

    const freqs = chordObj.freqs || [196, 246.94, 293.66, 392];
    const order = mode === 'fingerpick' ? [0, 2, 3, 4, 3, 2] : freqs.map((_, i) => i);

    order.forEach((strIdx, stepIdx) => {
      const freq = freqs[strIdx % freqs.length];
      const offset = mode === 'strum' ? stepIdx * 0.024 : mode === 'crescendo' ? stepIdx * 0.04 : stepIdx * 0.14;
      const start = now + offset;
      const dur = mode === 'crescendo' ? 2.6 : 1.7;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const osc3 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc3.type = 'sine';
      osc1.frequency.setValueAtTime(freq, start);
      osc2.frequency.setValueAtTime(freq * 2.002, start); // 미세 코러스 디튠
      osc3.frequency.setValueAtTime(freq * 0.5, start);

      const g2 = ctx.createGain(); g2.gain.value = 0.16;
      const g3 = ctx.createGain(); g3.gain.value = 0.18;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 1.4;
      if (mode === 'crescendo') {
        filter.frequency.setValueAtTime(240, start);
        filter.frequency.exponentialRampToValueAtTime(3600, start + dur * 0.82);
      } else {
        filter.frequency.setValueAtTime(2800, start);
        filter.frequency.exponentialRampToValueAtTime(620, start + dur);
      }

      const env = ctx.createGain();
      if (mode === 'crescendo') {
        env.gain.setValueAtTime(0.002, start);
        env.gain.linearRampToValueAtTime(0.30 * vel, start + dur * 0.78);
        env.gain.exponentialRampToValueAtTime(0.001, start + dur);
      } else {
        env.gain.setValueAtTime(0.001, start);
        env.gain.linearRampToValueAtTime(0.24 * vel, start + 0.018);
        env.gain.exponentialRampToValueAtTime(0.001, start + dur);
      }

      osc1.connect(filter);
      osc2.connect(g2); g2.connect(filter);
      osc3.connect(g3); g3.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      osc1.start(start); osc2.start(start); osc3.start(start);
      osc1.stop(start + dur + 0.05); osc2.stop(start + dur + 0.05); osc3.stop(start + dur + 0.05);
    });
  }

  async toggleLiveMicCollab(enabled, gainVal = 0.85) {
    if (!enabled) {
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      this.micGain = null;
      return false;
    }
    const ctx = this.ensureContext();
    if (!ctx || !navigator.mediaDevices?.getUserMedia) return false;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    });
    const src = ctx.createMediaStreamSource(stream);
    const g = ctx.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(this.masterGain);
    this.micStream = stream;
    this.micGain = g;
    return true;
  }

  // 스테레오 마스터 믹스 WAV 녹음 시작/중지
  startWavRecord() {
    const ctx = this.ensureContext();
    if (!ctx || this.recording) return false;
    this.recLeft = [];
    this.recRight = [];
    const node = ctx.createScriptProcessor(4096, 2, 2);
    node.onaudioprocess = (ev) => {
      if (!this.recording) return;
      this.recLeft.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
      this.recRight.push(new Float32Array(ev.inputBuffer.getChannelData(1)));
    };
    this.compressor.connect(node);
    node.connect(ctx.destination);
    this.recNode = node;
    this.recording = true;
    return true;
  }

  stopWavRecord() {
    if (!this.recording || !this.ctx) return null;
    this.recording = false;
    try {
      this.compressor.disconnect(this.recNode);
      this.recNode.disconnect();
    } catch (_) {}
    this.recNode = null;
    const totalLen = this.recLeft.reduce((s, a) => s + a.length, 0);
    if (totalLen === 0) return null;
    const L = new Float32Array(totalLen);
    const R = new Float32Array(totalLen);
    let off = 0;
    for (let i = 0; i < this.recLeft.length; i++) {
      L.set(this.recLeft[i], off);
      R.set(this.recRight[i], off);
      off += this.recLeft[i].length;
    }
    return encodeWavFromFloat32(L, R, this.ctx.sampleRate);
  }
}

export const haesungVjAudio = new HaesungVjAudioEngine();
