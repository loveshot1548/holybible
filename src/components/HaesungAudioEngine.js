// src/components/HaesungAudioEngine.js
// Haesung Pro Audio DSP Engine — 64-Voice Poly Piano/Synth · Plucked Guitar · 16-Step Worship Drums
// Ambient Pad Drone (12 Keys) · BPM Delay & Hall Reverb · Web MIDI Hardware · Chromatic Tuner · WAV Recorder

export const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const PIANO_PATCHES = [
  { id: 'grand', label: '그랜드 피아노', short: '그랜드', cutoff: 5200, decay: 2.3, attack: 0.008, type: 'triangle', harm: 0.34, detune: 2.5 },
  { id: 'felt', label: '펠트 피아노', short: '펠트', cutoff: 1950, decay: 2.6, attack: 0.022, type: 'sine', harm: 0.16, detune: 1.5 },
  { id: 'rhodes', label: '로즈 EP', short: '로즈 EP', cutoff: 3400, decay: 2.0, attack: 0.010, type: 'sine', harm: 0.42, detune: 4.5, bell: true },
  { id: 'organ', label: '하몬드 오르간', short: '오르간', cutoff: 3800, decay: 1.4, attack: 0.018, type: 'sawtooth', harm: 0.55, detune: 3.0, hold: true },
  { id: 'worship_synth', label: '워십 신디 리드', short: '신디', cutoff: 4200, decay: 1.8, attack: 0.016, type: 'sawtooth', harm: 0.48, detune: 8.5 },
  { id: 'warm_pad', label: '스트링 패드', short: '패드', cutoff: 2200, decay: 3.4, attack: 0.18, type: 'sawtooth', harm: 0.30, detune: 11.0 }
];

export const DRUM_TRACKS = [
  { id: 'kick', label: 'KICK', color: '#F59E0B' },
  { id: 'snare', label: 'SNARE', color: '#F43F5E' },
  { id: 'hhc', label: 'HH-C', color: '#38BDF8' },
  { id: 'hho', label: 'HH-O', color: '#A78BFA' },
  { id: 'clap', label: 'RIM/CLAP', color: '#34D399' },
  { id: 'tom', label: 'TOM', color: '#FB923C' }
];

export const DRUM_GROOVE_PRESETS = [
  {
    id: 'worship_ballad',
    label: '워십 발라드 8비트',
    bpm: 72,
    grid: {
      kick:  [1,0,0,0, 0,0,0,0, 1,0,1,0, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hhc:   [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
      hho:   [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,1],
      clap:  [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
      tom:   [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,1,0]
    }
  },
  {
    id: 'modern_hillsong',
    label: '모던 워십 4/4 드라이브',
    bpm: 124,
    grid: {
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hhc:   [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
      hho:   [0,0,0,1, 0,0,0,0, 0,0,0,1, 0,0,0,1],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      tom:   [0,0,1,0, 0,0,0,0, 0,0,1,0, 0,0,1,1]
    }
  },
  {
    id: 'acoustic_cajon',
    label: '어쿠스틱 카혼',
    bpm: 84,
    grid: {
      kick:  [1,0,0,1, 0,0,1,0, 1,0,0,0, 0,0,1,0],
      snare: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      hhc:   [1,1,0,1, 1,0,1,1, 1,1,0,1, 1,0,1,1],
      hho:   [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      tom:   [0,0,0,0, 0,0,0,1, 0,0,0,0, 0,1,0,0]
    }
  },
  {
    id: 'gospel_groove',
    label: '가스펠 찬양 그루브',
    bpm: 96,
    grid: {
      kick:  [1,0,0,1, 0,0,0,1, 0,0,1,0, 0,1,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,1,0,0, 1,0,0,1],
      hhc:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,0],
      hho:   [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,1],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      tom:   [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0]
    }
  },
  {
    id: 'ambient_pulse',
    label: '기도회 앰비언트 펄스',
    bpm: 66,
    grid: {
      kick:  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
      snare: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      hhc:   [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      hho:   [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      clap:  [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
      tom:   [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,1,0]
    }
  }
];

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToNoteLabel(midi) {
  const oct = Math.floor(midi / 12) - 1;
  return `${SHARP_NAMES[((midi % 12) + 12) % 12]}${oct}`;
}

// 1-Finger Worship Lush Voicing Generator (root midi -> rich add9/sus2/maj7 voicing!)
export function buildWorshipChordMidi(rootMidi, keyRootIdx = 7, mode = 'add9') {
  const rel = ((rootMidi - keyRootIdx) % 12 + 12) % 12;
  const isMinorDeg = [2, 4, 9].includes(rel); // ii, iii, vi in major key
  if (mode === 'power') return [rootMidi, rootMidi + 7, rootMidi + 12];
  if (mode === 'sus2') return [rootMidi, rootMidi + 2, rootMidi + 7, rootMidi + 12];
  if (isMinorDeg) {
    return [rootMidi, rootMidi + 3, rootMidi + 7, rootMidi + 10, rootMidi + 14];
  }
  return [rootMidi, rootMidi + 4, rootMidi + 7, rootMidi + 14];
}

// =====================================================================
// Singleton Pro WebAudio Engine
// =====================================================================
class HaesungAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.analyser = null;
    this.reverbSend = null;
    this.reverbNode = null;
    this.delaySend = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.filterNode = null;
    this.noiseBuffer = null;

    this.activeVoices = new Map(); // midi -> array of stop handles
    this.padNodes = null;
    this.padKeyIdx = null;
    this.padGain = null;

    // WAV Recording
    this.mediaDest = null;
    this.recorder = null;
    this.recordedChunks = [];
    this.isRecording = false;
    this.fftData = new Uint8Array(64);
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      this.ctx = ctx;

      // Master Filter -> Compressor -> MasterGain -> Analyser -> Destination
      this.filterNode = ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = 14000;
      this.filterNode.Q.value = 0.7;

      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 0.82;

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.fftData = new Uint8Array(this.analyser.frequencyBinCount);

      // Algorithmic Cathedral Reverb Impulse
      this.reverbNode = ctx.createConvolver();
      this.reverbNode.buffer = this._buildImpulseResponse(ctx, 2.3, 2.8);
      this.reverbSend = ctx.createGain();
      this.reverbSend.gain.value = 0.28;

      // BPM-Synced Worship Stereo-feel Delay
      this.delayNode = ctx.createDelay(1.5);
      this.delayNode.delayTime.value = 0.375;
      this.delayFeedback = ctx.createGain();
      this.delayFeedback.gain.value = 0.32;
      this.delaySend = ctx.createGain();
      this.delaySend.gain.value = 0.16;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2600;

      this.filterNode.connect(this.compressor);
      this.filterNode.connect(this.reverbSend);
      this.reverbSend.connect(this.reverbNode);
      this.reverbNode.connect(this.compressor);

      this.filterNode.connect(this.delaySend);
      this.delaySend.connect(this.delayNode);
      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.compressor);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(ctx.destination);

      // Noise buffer for snare / hi-hat / clap
      this.noiseBuffer = this._buildNoiseBuffer(ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _buildImpulseResponse(ctx, duration = 2.2, decay = 2.6) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
    }
    return buf;
  }

  _buildNoiseBuffer(ctx) {
    const len = ctx.sampleRate * 1.0;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  setMasterFx({ volume, reverb, delay, cutoff, bpm }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (typeof volume === 'number') this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), now, 0.02);
    if (typeof reverb === 'number') this.reverbSend.gain.setTargetAtTime(Math.max(0, Math.min(0.85, reverb)), now, 0.03);
    if (typeof delay === 'number') this.delaySend.gain.setTargetAtTime(Math.max(0, Math.min(0.65, delay)), now, 0.03);
    if (typeof cutoff === 'number') this.filterNode.frequency.setTargetAtTime(Math.max(300, Math.min(16000, cutoff)), now, 0.03);
    if (typeof bpm === 'number' && bpm > 30) {
      // Dotted 8th worship delay time
      const dotted8th = (60 / bpm) * 0.75;
      this.delayNode.delayTime.setTargetAtTime(Math.min(1.4, Math.max(0.08, dotted8th)), now, 0.04);
    }
  }

  // Real-time FFT energy for VJ visualizer (returns { bass, mid, treble, energy, bars })
  getSpectrumEnergy() {
    if (!this.analyser) return { bass: 0, mid: 0, treble: 0, energy: 0, bars: [] };
    this.analyser.getByteFrequencyData(this.fftData);
    const n = this.fftData.length;
    let b = 0, m = 0, t = 0;
    const bEnd = Math.floor(n * 0.22);
    const mEnd = Math.floor(n * 0.62);
    for (let i = 0; i < n; i++) {
      const v = this.fftData[i] / 255;
      if (i < bEnd) b += v;
      else if (i < mEnd) m += v;
      else t += v;
    }
    const bass = b / Math.max(1, bEnd);
    const mid = m / Math.max(1, mEnd - bEnd);
    const treble = t / Math.max(1, n - mEnd);
    const energy = bass * 0.5 + mid * 0.35 + treble * 0.15;
    return { bass, mid, treble, energy, bars: Array.from(this.fftData.slice(0, 32)) };
  }

  // =====================================================================
  // 1. Piano / Synth 64-Voice Polyphonic Note Trigger
  // =====================================================================
  playNote(midi, velocity = 0.8, patchId = 'grand', sustain = true) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const patch = PIANO_PATCHES.find((p) => p.id === patchId) || PIANO_PATCHES[0];
    const now = ctx.currentTime;
    const freq = midiToFreq(midi);
    const vel = Math.max(0.12, Math.min(1, velocity));

    const env = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(14000, patch.cutoff * (0.55 + vel * 0.75)), now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, patch.cutoff * 0.35), now + patch.decay);

    const osc1 = ctx.createOscillator();
    osc1.type = patch.type;
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = patch.bell ? 'sine' : 'triangle';
    osc2.frequency.setValueAtTime(patch.bell ? freq * 2 : freq, now);
    osc2.detune.setValueAtTime(patch.detune, now);

    const g2 = ctx.createGain();
    g2.gain.value = patch.harm;

    const peak = vel * (patch.hold ? 0.24 : 0.34);
    env.gain.setValueAtTime(0.0008, now);
    env.gain.linearRampToValueAtTime(peak, now + patch.attack);
    const tail = sustain ? patch.decay * 1.35 : patch.decay * 0.55;
    env.gain.exponentialRampToValueAtTime(0.0006, now + patch.attack + tail);

    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);
    lp.connect(env);
    env.connect(this.filterNode);

    osc1.start(now);
    osc2.start(now);
    const stopAt = now + patch.attack + tail + 0.05;
    osc1.stop(stopAt);
    osc2.stop(stopAt);

    const handle = {
      release: () => {
        try {
          const t = ctx.currentTime;
          env.gain.cancelScheduledValues(t);
          env.gain.setValueAtTime(Math.max(0.001, env.gain.value), t);
          env.gain.exponentialRampToValueAtTime(0.0005, t + 0.16);
          osc1.stop(t + 0.18);
          osc2.stop(t + 0.18);
        } catch (_) {}
      }
    };
    const arr = this.activeVoices.get(midi) || [];
    arr.push(handle);
    this.activeVoices.set(midi, arr.slice(-4));
  }

  releaseNote(midi) {
    const arr = this.activeVoices.get(midi);
    if (!arr || !arr.length) return;
    arr.forEach((h) => h.release());
    this.activeVoices.delete(midi);
  }

  // =====================================================================
  // 2. Plucked Acoustic / Electric Worship Guitar Engine
  // =====================================================================
  playGuitarString(midi, velocity = 0.85, tone = 'acoustic', delaySec = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + Math.max(0, delaySec);
    const freq = midiToFreq(midi);
    const vel = Math.max(0.15, Math.min(1, velocity));

    const env = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const startCut = tone === 'electric' ? 4600 : tone === 'nylon' ? 2400 : 3600;
    lp.frequency.setValueAtTime(startCut * (0.65 + vel * 0.55), now);
    lp.frequency.exponentialRampToValueAtTime(tone === 'electric' ? 950 : 620, now + 1.8);

    const osc1 = ctx.createOscillator();
    osc1.type = tone === 'nylon' ? 'triangle' : 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2.detune.setValueAtTime(tone === 'electric' ? 5 : 2, now);

    const g2 = ctx.createGain();
    g2.gain.value = tone === 'electric' ? 0.35 : 0.22;

    // Subtle pluck transient click
    const pluckEnv = ctx.createGain();
    pluckEnv.gain.setValueAtTime(0.08 * vel, now);
    pluckEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.value = Math.min(4800, freq * 3.5);
    noise.connect(nFilter);
    nFilter.connect(pluckEnv);
    pluckEnv.connect(this.filterNode);
    noise.start(now);
    noise.stop(now + 0.025);

    const dur = tone === 'electric' ? 2.6 : 2.1;
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(vel * 0.24, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0007, now + dur);

    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);
    lp.connect(env);
    env.connect(this.filterNode);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.04);
    osc2.stop(now + dur + 0.04);
  }

  strumGuitarChord(midiList = [], direction = 'down', tone = 'acoustic', velocity = 0.85) {
    const ordered = direction === 'up' ? [...midiList].reverse() : [...midiList];
    ordered.forEach((m, idx) => {
      this.playGuitarString(m, velocity * (0.88 + idx * 0.02), tone, idx * 0.024);
    });
  }

  // =====================================================================
  // 3. Infinite Ambient Worship Pad Drone (Hillsong/Bethel Style)
  // =====================================================================
  setAmbientPad(enabled, keyRootIdx = 7, level = 0.32) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (!enabled) {
      if (this.padNodes && this.padGain) {
        const g = this.padGain;
        const nodes = this.padNodes;
        g.gain.cancelScheduledValues(now);
        g.gain.setTargetAtTime(0.0001, now, 0.45);
        setTimeout(() => {
          nodes.forEach((n) => { try { n.stop(); } catch (_) {} });
        }, 1800);
      }
      this.padNodes = null;
      this.padGain = null;
      this.padKeyIdx = null;
      return;
    }

    if (this.padNodes && this.padKeyIdx === keyRootIdx && this.padGain) {
      this.padGain.gain.setTargetAtTime(Math.max(0.02, Math.min(0.55, level)), now, 0.15);
      return;
    }

    // Crossfade out old pad
    if (this.padNodes && this.padGain) {
      const oldG = this.padGain;
      const oldN = this.padNodes;
      oldG.gain.setTargetAtTime(0.0001, now, 0.5);
      setTimeout(() => oldN.forEach((n) => { try { n.stop(); } catch (_) {} }), 2000);
    }

    const baseMidi = 48 + ((keyRootIdx % 12) + 12) % 12; // C3..B3
    const padNotes = [baseMidi - 12, baseMidi, baseMidi + 7, baseMidi + 12, baseMidi + 14];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, now);
    lp.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.04, Math.min(0.5, level)), now + 1.4);

    const created = [];
    padNotes.forEach((m, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(m), now);
      osc.detune.setValueAtTime((idx - 2) * 5.5, now);
      const subG = ctx.createGain();
      subG.gain.value = idx === 0 ? 0.24 : 0.14;
      osc.connect(subG);
      subG.connect(lp);
      osc.start(now);
      created.push(osc);
    });

    lp.connect(gain);
    gain.connect(this.filterNode);
    this.padNodes = created;
    this.padGain = gain;
    this.padKeyIdx = keyRootIdx;
  }

  // =====================================================================
  // 4. Synthesized Worship Drum Machine & Metronome Click
  // =====================================================================
  playDrumHit(trackId, velocity = 0.9) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const v = Math.max(0.1, Math.min(1, velocity));

    if (trackId === 'kick') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      g.gain.setValueAtTime(0.85 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (trackId === 'snare') {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1100;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.45 * v, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      noise.connect(hp); hp.connect(ng); ng.connect(this.filterNode);
      noise.start(now); noise.stop(now + 0.21);

      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, now);
      body.frequency.exponentialRampToValueAtTime(110, now + 0.09);
      bg.gain.setValueAtTime(0.38 * v, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      body.connect(bg); bg.connect(this.filterNode);
      body.start(now); body.stop(now + 0.15);
    } else if (trackId === 'hhc' || trackId === 'hho') {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6800;
      const g = ctx.createGain();
      const dur = trackId === 'hho' ? 0.28 : 0.065;
      g.gain.setValueAtTime(0.24 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(hp); hp.connect(g); g.connect(this.filterNode);
      noise.start(now); noise.stop(now + dur + 0.02);
    } else if (trackId === 'clap') {
      [0, 0.012, 0.024].forEach((off) => {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1650;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.28 * v, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
        noise.connect(bp); bp.connect(g); g.connect(this.filterNode);
        noise.start(now + off); noise.stop(now + off + 0.14);
      });
    } else if (trackId === 'tom') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(86, now + 0.18);
      g.gain.setValueAtTime(0.52 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g); g.connect(this.filterNode);
      osc.start(now); osc.stop(now + 0.26);
    }
  }

  playClick(accent = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 1320 : 880, now);
    g.gain.setValueAtTime(accent ? 0.22 : 0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  // =====================================================================
  // 5. Real-Time Master Mix Audio Recorder (WebM / Downloadable Audio)
  // =====================================================================
  startRecording() {
    const ctx = this.ensureContext();
    if (!ctx || typeof MediaRecorder === 'undefined') return false;
    try {
      if (!this.mediaDest) {
        this.mediaDest = ctx.createMediaStreamDestination();
        this.masterGain.connect(this.mediaDest);
      }
      this.recordedChunks = [];
      this.recorder = new MediaRecorder(this.mediaDest.stream);
      this.recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.recordedChunks.push(e.data);
      };
      this.recorder.start();
      this.isRecording = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  stopRecording() {
    return new Promise((resolve) => {
      if (!this.recorder || !this.isRecording) return resolve(null);
      this.recorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: this.recorder.mimeType || 'audio/webm' });
        this.isRecording = false;
        resolve(blob);
      };
      this.recorder.stop();
    });
  }
}

export const audioEngine = new HaesungAudioEngine();

// =====================================================================
// 6. Autocorrelation Pitch Detection (Chromatic Mic Tuner)
// =====================================================================
export function detectPitchHz(timeDomainFloat32, sampleRate) {
  const n = timeDomainFloat32.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += timeDomainFloat32[i] * timeDomainFloat32[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.015) return null;

  let bestOff = -1;
  let bestCorr = 0;
  const minLag = Math.floor(sampleRate / 1100);
  const maxLag = Math.min(n - 1, Math.floor(sampleRate / 65));

  for (let lag = minLag; lag < maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < n - lag; i++) {
      corr += timeDomainFloat32[i] * timeDomainFloat32[i + lag];
    }
    if (corr > bestCorr) {
      bestCorr = corr;
      bestOff = lag;
    }
  }
  if (bestOff <= 0) return null;
  const hz = sampleRate / bestOff;
  const midiFloat = 69 + 12 * Math.log2(hz / 440);
  const nearestMidi = Math.round(midiFloat);
  const cents = Math.round((midiFloat - nearestMidi) * 100);
  return {
    hz: Number(hz.toFixed(1)),
    note: midiToNoteLabel(nearestMidi),
    cents
  };
}
