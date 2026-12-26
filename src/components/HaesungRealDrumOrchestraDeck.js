// src/components/HaesungRealDrumOrchestraDeck.js
// 해성교회 리얼 어쿠스틱 드럼 킷(실사 탑다운 SVG · HD 샘플 로더 · 퀵필인) · 프로 메트로놈 · 풀 오케스트라 10악기 믹서
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
  Sparkles,
  Music,
  ListMusic,
  ChevronLeft,
  ChevronRight,
  Mic
} from 'lucide-react';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

const TONE_DRUMS_CDN = 'https://tonejs.github.io/audio/drum-samples/acoustic-kit';
const DRUM_SAMPLE_MAP = {
  kick: { local: '/samples/drums/kick.mp3', cdn: `${TONE_DRUMS_CDN}/kick.mp3` },
  snare: { local: '/samples/drums/snare.mp3', cdn: `${TONE_DRUMS_CDN}/snare.mp3` },
  hhc: { local: '/samples/drums/hihat.mp3', cdn: `${TONE_DRUMS_CDN}/hihat.mp3` },
  tomH: { local: '/samples/drums/tom1.mp3', cdn: `${TONE_DRUMS_CDN}/tom1.mp3` },
  tomM: { local: '/samples/drums/tom2.mp3', cdn: `${TONE_DRUMS_CDN}/tom2.mp3` },
  tomF: { local: '/samples/drums/tom3.mp3', cdn: `${TONE_DRUMS_CDN}/tom3.mp3` }
};

// ============================================================================
// 1. 프로 Web Audio 엔진 (HD 어쿠스틱 드럼 샘플 + 다층 물리 DSP + 메트로놈 + 오케스트라)
// ============================================================================
class RealDrumOrchestraAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.reverbGain = null;
    this.noiseBuf = null;
    this.drumBuffers = {};
    this.samplesBooted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;

      const sr = this.ctx.sampleRate;
      const irLen = Math.floor(sr * 2.2);
      const ir = this.ctx.createBuffer(2, irLen, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < lenClamp(irLen); i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.5);
        }
      }
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = ir;
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.34;

      this.noiseBuf = this.ctx.createBuffer(1, sr * 2, sr);
      const nd = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

      this.master.connect(comp);
      this.master.connect(this.reverb);
      this.reverb.connect(this.reverbGain);
      this.reverbGain.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  async loadRealDrumSamples(onReady) {
    if (this.samplesBooted) return Object.keys(this.drumBuffers).length;
    this.samplesBooted = true;
    const ctx = this.ensure();
    let loaded = 0;

    await Promise.all(
      Object.entries(DRUM_SAMPLE_MAP).map(async ([id, urls]) => {
        for (const url of [urls.local, urls.cdn]) {
          try {
            const res = await fetch(url);
            if (!res.ok) continue;
            const ab = await res.arrayBuffer();
            if (ab.byteLength < 256) continue;
            this.drumBuffers[id] = await ctx.decodeAudioData(ab);
            loaded += 1;
            break;
          } catch (_) {}
        }
      })
    );
    if (typeof onReady === 'function') onReady(loaded);
    return loaded;
  }

  setReverbLevel(v) {
    this.ensure();
    if (this.reverbGain) this.reverbGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  // --- 리얼 어쿠스틱 드럼 10피스 (HD 실제 샘플 우선 -> 없으면 다층 물리 DSP) ---
  hitDrum(piece, opts = {}) {
    const { vol = 0.88, punch = 0.65, pitch = 0, when = 0 } = opts;
    const ctx = this.ensure();
    const t = Math.max(ctx.currentTime, when || ctx.currentTime);
    const pMult = Math.pow(2, pitch / 12);

    // 1) 실제 녹음된 HD 드럼 샘플이 로드되어 있으면 우선 재생!
    const buf = this.drumBuffers[piece];
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(pMult, t);

      const eq = ctx.createBiquadFilter();
      eq.type = piece === 'kick' ? 'lowshelf' : 'highshelf';
      eq.frequency.value = piece === 'kick' ? 110 : 3200;
      eq.gain.value = (punch - 0.5) * 10;

      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * 1.05, t);

      src.connect(eq);
      eq.connect(g);
      g.connect(this.master);
      src.start(t);
      return;
    }

    // 2) 심벌/오픈햇/림샷 및 오프라인 폴백용 고품질 물리 DSP
    if (piece === 'kick') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime((155 + punch * 45) * pMult, t);
      osc.frequency.exponentialRampToValueAtTime(42 * pMult, t + 0.14);
      g.gain.setValueAtTime(vol * 0.92, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + 0.38);
    } else if (piece === 'snare' || piece === 'rim') {
      const isRim = piece === 'rim';
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime((isRim ? 460 : 210) * pMult, t);
      body.frequency.exponentialRampToValueAtTime((isRim ? 290 : 120) * pMult, t + 0.08);
      bg.gain.setValueAtTime(vol * (isRim ? 0.55 : 0.48), t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + (isRim ? 0.055 : 0.14));
      body.connect(bg); bg.connect(this.master);
      body.start(t); body.stop(t + 0.16);

      const ns = ctx.createBufferSource();
      ns.buffer = this.noiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = isRim ? 3400 : 1950 + punch * 900;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol * (isRim ? 0.28 : 0.58), t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + (isRim ? 0.05 : 0.22));
      ns.connect(flt); flt.connect(ng); ng.connect(this.master);
      ns.start(t); ns.stop(t + 0.24);
    } else if (piece === 'tomH' || piece === 'tomM' || piece === 'tomF') {
      const base = piece === 'tomH' ? 235 : piece === 'tomM' ? 168 : 108;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * 1.45 * pMult, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.78 * pMult, t + 0.24);
      g.gain.setValueAtTime(vol * 0.75, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + 0.4);
    } else if (piece === 'hhc' || piece === 'hho' || piece === 'crashL' || piece === 'crashR' || piece === 'ride') {
      const dur = piece === 'hhc' ? 0.075 : piece === 'hho' ? 0.45 : piece === 'ride' ? 0.95 : 1.85;
      const ns = ctx.createBufferSource();
      ns.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = piece === 'crashL' ? 4000 : piece === 'crashR' ? 4800 : piece === 'ride' ? 6000 : 7500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * (piece.startsWith('crash') ? 0.50 : 0.30), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      ns.connect(hp); hp.connect(g); g.connect(this.master);
      ns.start(t); ns.stop(t + dur + 0.05);

      // 라이드/크래시 금속성 벨 배음 추가
      if (piece === 'ride' || piece.startsWith('crash')) {
        const bell = ctx.createOscillator();
        const bg = ctx.createGain();
        bell.type = 'triangle';
        bell.frequency.setValueAtTime((piece === 'ride' ? 2850 : 2100) * pMult, t);
        bg.gain.setValueAtTime(vol * 0.08, t);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.6);
        bell.connect(bg); bg.connect(this.master);
        bell.start(t); bell.stop(t + dur * 0.65);
      }
    }
  }

  playClick(soundId, isAccent, beatNum, vol = 0.8, pitchSemi = 0) {
    const ctx = this.ensure();
    const t = ctx.currentTime;
    const pMult = Math.pow(2, pitchSemi / 12);

    if (soundId === 'voice_en' || soundId === 'voice_ko') {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
          const enWords = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];
          const koWords = ['하나', '둘', '셋', '넷', '다섯', '여섯'];
          const u = new SpeechSynthesisUtterance(
            soundId === 'voice_en' ? (enWords[beatNum - 1] || String(beatNum)) : (koWords[beatNum - 1] || String(beatNum))
          );
          u.lang = soundId === 'voice_en' ? 'en-US' : 'ko-KR';
          u.rate = 1.45;
          u.volume = Math.min(1, vol);
          window.speechSynthesis.speak(u);
        } catch (_) {}
      }
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime((isAccent ? 1200 : 880) * pMult, t);
      g.gain.setValueAtTime(vol * 0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.03);
      return;
    }

    if (soundId === 'shaker') { this.hitDrum('hhc', { vol: vol * (isAccent ? 0.9 : 0.45), pitch: pitchSemi }); return; }
    if (soundId === 'cross_stick') { this.hitDrum('rim', { vol: vol * (isAccent ? 0.95 : 0.55), pitch: pitchSemi }); return; }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (soundId === 'woodblock') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime((isAccent ? 980 : 720) * pMult, t);
      osc.frequency.exponentialRampToValueAtTime((isAccent ? 620 : 480) * pMult, t + 0.045);
    } else if (soundId === 'cowbell') {
      osc.type = 'square';
      osc.frequency.setValueAtTime((isAccent ? 820 : 560) * pMult, t);
    } else if (soundId === 'clave') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((isAccent ? 2450 : 1950) * pMult, t);
    } else {
      osc.type = soundId === 'gentle' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime((isAccent ? 1560 : 1040) * pMult, t);
    }
    g.gain.setValueAtTime(vol * (isAccent ? 0.42 : 0.24), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (soundId === 'cowbell' ? 0.11 : 0.055));
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + 0.13);
  }

  playOrchestraNote(instId, midi, vol = 0.7, dur = 1.6, when = 0) {
    const ctx = this.ensure();
    const t = Math.max(ctx.currentTime, when || ctx.currentTime);
    const freq = midiToFreq(midi);

    if (instId === 'cymbals') {
      const ns = ctx.createBufferSource();
      ns.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3400, t);
      bp.frequency.exponentialRampToValueAtTime(6800, t + dur * 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.36, t + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      ns.connect(bp); bp.connect(g); g.connect(this.master);
      ns.start(t); ns.stop(t + dur + 0.05);
      return;
    }
    if (instId === 'timpani') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 1.12, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.09);
      g.gain.setValueAtTime(vol * 0.65, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(1.4, dur));
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + 1.5);
      return;
    }
    if (instId === 'xylophone' || instId === 'harp') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = instId === 'xylophone' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(instId === 'xylophone' ? freq * 2 : freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.42, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (instId === 'xylophone' ? 0.42 : 1.5));
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + 1.6);
      return;
    }

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    const isBowed = ['violin', 'cello', 'contrabass'].includes(instId);
    const isWoodwind = ['flute', 'clarinet'].includes(instId);
    osc1.type = isWoodwind ? (instId === 'flute' ? 'sine' : 'triangle') : 'sawtooth';
    osc2.type = isWoodwind ? 'sine' : 'triangle';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq, t);
    osc2.detune.value = isBowed ? 7 : 3;

    flt.type = 'lowpass';
    const cut = instId === 'violin' ? 3600 : instId === 'cello' ? 1600 : instId === 'contrabass' ? 620 : instId === 'flute' ? 4200 : instId === 'brass' ? 2400 : 1900;
    flt.frequency.setValueAtTime(cut, t);

    const atk = isBowed ? 0.24 : isWoodwind ? 0.09 : 0.14;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * (isBowed ? 0.16 : 0.22), t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc1.connect(flt); osc2.connect(flt);
    flt.connect(g); g.connect(this.master);
    osc1.start(t); osc2.start(t);
    osc1.stop(t + dur + 0.06); osc2.stop(t + dur + 0.06);
  }
}

function lenClamp(n) { return Math.max(1, n); }

const METRONOME_SOUNDS = [
  { id: 'digital', label: '디지털' },
  { id: 'woodblock', label: '우드블록' },
  { id: 'cowbell', label: '카우벨' },
  { id: 'gentle', label: '젠틀' },
  { id: 'cross_stick', label: '크로스 스틱' },
  { id: 'shaker', label: '쉐이커' },
  { id: 'clave', label: '클라베' },
  { id: 'voice_en', label: '영어 카운트 (1-2-3-4)' },
  { id: 'voice_ko', label: '한국어 카운트 (하나-둘)' }
];

const SUNDAY_SETLIST = [
  { id: 's1', title: 'Morning Light (경배와 찬양)', bpm: 110, sig: '4/4', countIn: 2 },
  { id: 's2', title: '은혜 (내가 누려왔던 모든 것들이)', bpm: 72, sig: '4/4', countIn: 1 },
  { id: 's3', title: 'Yeshua (예슈아)', bpm: 68, sig: '4/4', countIn: 1 },
  { id: 's4', title: '주님 다시 오실 때까지', bpm: 84, sig: '6/8', countIn: 1 }
];

const INITIAL_ORCHESTRA = [
  { id: 'violin', name: '바이올린 (Violin I/II)', family: '현악', color: '#F59E0B', octOffset: 12, vol: 0.78, mute: false, solo: false },
  { id: 'cello', name: '첼로 (Cello)', family: '현악', color: '#EA580C', octOffset: -12, vol: 0.80, mute: false, solo: false },
  { id: 'contrabass', name: '콘트라베이스 (Contrabass)', family: '현악', color: '#B45309', octOffset: -24, vol: 0.72, mute: false, solo: false },
  { id: 'flute', name: '플룻 (Flute)', family: '목관', color: '#38BDF8', octOffset: 24, vol: 0.65, mute: false, solo: false },
  { id: 'clarinet', name: '클라리넷 · 오보에', family: '목관', color: '#0EA5E9', octOffset: 12, vol: 0.58, mute: false, solo: false },
  { id: 'brass', name: '프렌치 호른 · 브라스', family: '금관', color: '#EAB308', octOffset: 0, vol: 0.62, mute: false, solo: false },
  { id: 'xylophone', name: '실로폰 · 마림바', family: '타악', color: '#10B981', octOffset: 12, vol: 0.60, mute: false, solo: false },
  { id: 'timpani', name: '팀파니 (Timpani)', family: '타악', color: '#EF4444', octOffset: -24, vol: 0.74, mute: false, solo: false },
  { id: 'cymbals', name: '심벌즈 스웰 (Cymbals)', family: '타악', color: '#FACC15', octOffset: 0, vol: 0.68, mute: false, solo: false },
  { id: 'harp', name: '콘서트 하프 (Harp)', family: '발현', color: '#A855F7', octOffset: 12, vol: 0.70, mute: false, solo: false }
];

// 탑다운 실사 드럼 킷 SVG 좌표 및 규격
const REAL_DRUM_PIECES = [
  { id: 'crashL', kind: 'cymbal', cx: 165, cy: 118, r: 84, label: 'CRASH L', sub: '크래시' },
  { id: 'ride', kind: 'cymbal', cx: 635, cy: 125, r: 90, label: 'RIDE', sub: '라이드' },
  { id: 'hhc', kind: 'cymbal', cx: 125, cy: 268, r: 62, label: 'HI-HAT', sub: '하이햇' },
  { id: 'kick', kind: 'kick', cx: 400, cy: 170, r: 78, label: 'KICK', sub: '베이스 킥' },
  { id: 'tomH', kind: 'drum', cx: 318, cy: 158, r: 58, shell: '#9A3412', label: 'HIGH TOM', sub: '하이탐' },
  { id: 'tomM', kind: 'drum', cx: 482, cy: 158, r: 64, shell: '#7C2D12', label: 'MID TOM', sub: '미드탐' },
  { id: 'snare', kind: 'drum', cx: 266, cy: 298, r: 72, shell: '#64748B', label: 'SNARE', sub: '스네어' },
  { id: 'tomF', kind: 'drum', cx: 565, cy: 296, r: 78, shell: '#7C2D12', label: 'FLOOR TOM', sub: '플로어탐' }
];

export default function HaesungRealDrumOrchestraDeck({
  bpm = 72,
  setBpm,
  keyOffset = 0,
  notify
}) {
  const audioRef = useRef(null);
  const getAudio = () => {
    if (!audioRef.current) audioRef.current = new RealDrumOrchestraAudio();
    return audioRef.current;
  };

  const [tab, setTab] = useState('drums');
  const [hitFlash, setHitFlash] = useState({});
  const [drumSampleCount, setDrumSampleCount] = useState(0);
  const [drumPunch, setDrumPunch] = useState(0.68);
  const [drumReverb, setDrumReverb] = useState(0.35);
  const [drumPitch, setDrumPitch] = useState(0);

  // 프로 메트로놈 상태
  const [metroOn, setMetroOn] = useState(false);
  const [metroSound, setMetroSound] = useState('voice_en');
  const [timeSig, setTimeSig] = useState('4/4');
  const [subDiv, setSubDiv] = useState(1);
  const [metroBeat, setMetroBeat] = useState(1);
  const [metroVol, setMetroVol] = useState(0.82);
  const [metroPitch, setMetroPitch] = useState(0);
  const [activeSetIdx, setActiveSetIdx] = useState(0);
  const metroStepRef = useRef(0);

  // 풀 오케스트라 상태
  const [orchTracks, setOrchTracks] = useState(INITIAL_ORCHESTRA);
  const [orchReverb, setOrchReverb] = useState(0.42);
  const [orchChordIdx, setOrchChordIdx] = useState(0);

  const toast = (m) => { if (typeof notify === 'function') notify(m); };
  const beatsPerBar = timeSig === '3/4' ? 3 : timeSig === '6/8' ? 6 : timeSig === '2/4' ? 2 : 4;

  // 첫 터치 또는 마운트 시 실제 HD 어쿠스틱 드럼 샘플 자동 프리로드
  const bootDrumSamples = useCallback(() => {
    getAudio().loadRealDrumSamples((cnt) => setDrumSampleCount(cnt));
  }, []);

  const triggerDrum = useCallback((piece, vol = 0.90, when = 0) => {
    const a = getAudio();
    if (!a.samplesBooted) a.loadRealDrumSamples((cnt) => setDrumSampleCount(cnt));
    a.setReverbLevel(drumReverb);
    a.hitDrum(piece, { vol, punch: drumPunch, pitch: drumPitch, when });
    setHitFlash((prev) => ({ ...prev, [piece]: Date.now() }));
    setTimeout(() => {
      setHitFlash((prev) => {
        const next = { ...prev };
        delete next[piece];
        return next;
      });
    }, 180);
  }, [drumReverb, drumPunch, drumPitch]);

  const runQuickFill = (kind) => {
    const a = getAudio();
    const t0 = a.ensure().currentTime;
    const step = 60 / Math.max(50, bpm) / 4;
    if (kind === 'rlr_roll') {
      const seq = ['snare', 'snare', 'tomH', 'tomH', 'tomM', 'tomM', 'tomF', 'tomF', 'crashL'];
      seq.forEach((p, i) => setTimeout(() => triggerDrum(p, 0.72 + i * 0.03), Math.round(i * step * 1000)));
      toast('RLR 16비트 탐 롤 필인 실행!');
    } else if (kind === 'worship_buildup') {
      for (let i = 0; i < 8; i++) {
        setTimeout(() => {
          triggerDrum('kick', 0.55 + i * 0.05);
          triggerDrum('tomF', 0.48 + i * 0.06);
          if (i === 7) triggerDrum('crashL', 0.95);
        }, Math.round(i * step * 2 * 1000));
      }
      toast('워십 크레센도 빌드업 실행!');
    } else if (kind === 'crash_stop') {
      triggerDrum('kick', 0.95, t0);
      triggerDrum('crashL', 0.92, t0);
      triggerDrum('ride', 0.85, t0);
    }
  };

  useEffect(() => {
    if (!metroOn) return undefined;
    const ms = Math.round((60 / Math.max(40, Math.min(200, bpm)) / subDiv) * 1000);
    const tick = () => {
      const step = metroStepRef.current;
      const isMainBeat = step % subDiv === 0;
      const beatNum = (Math.floor(step / subDiv) % beatsPerBar) + 1;
      if (isMainBeat) {
        setMetroBeat(beatNum);
        getAudio().playClick(metroSound, beatNum === 1, beatNum, metroVol, metroPitch);
      } else {
        getAudio().playClick('shaker', false, beatNum, metroVol * 0.45, metroPitch);
      }
      metroStepRef.current = (step + 1) % (beatsPerBar * subDiv);
    };
    tick();
    const id = setInterval(tick, ms);
    return () => clearInterval(id);
  }, [metroOn, bpm, subDiv, beatsPerBar, metroSound, metroVol, metroPitch]);

  const handleTempoAnchor = () => {
    metroStepRef.current = 0;
    setMetroBeat(1);
    getAudio().playClick(metroSound, true, 1, metroVol, metroPitch);
    toast('TEMPO ANCHOR — 1박으로 즉시 정렬되었습니다!');
  };

  const orchChords = useMemo(() => {
    const base = [
      { label: 'I (C)', root: 60, notes: [60, 64, 67, 72] },
      { label: 'V/7 (G/B)', root: 59, notes: [59, 62, 67, 71] },
      { label: 'vi (Am7)', root: 57, notes: [57, 60, 64, 67] },
      { label: 'IV (Fmaj7)', root: 53, notes: [53, 57, 60, 64] },
      { label: 'ii (Dm7)', root: 50, notes: [50, 53, 57, 60] },
      { label: 'V (G)', root: 55, notes: [55, 59, 62, 67] }
    ];
    return base.map((c) => ({
      ...c,
      root: c.root + keyOffset,
      notes: c.notes.map((n) => n + keyOffset),
      keyName: NOTE_NAMES[((c.root + keyOffset) % 12 + 12) % 12]
    }));
  }, [keyOffset]);

  const playFullOrchestraChord = (idx) => {
    setOrchChordIdx(idx);
    const ch = orchChords[idx] || orchChords[0];
    const a = getAudio();
    a.setReverbLevel(orchReverb);
    const anySolo = orchTracks.some((t) => t.solo);
    const t0 = a.ensure().currentTime;

    orchTracks.forEach((tr) => {
      if (tr.mute || (anySolo && !tr.solo)) return;
      if (tr.id === 'cymbals') a.playOrchestraNote('cymbals', ch.root, tr.vol, 2.2, t0);
      else if (tr.id === 'timpani' || tr.id === 'contrabass') a.playOrchestraNote(tr.id, ch.root + tr.octOffset, tr.vol, 1.8, t0);
      else if (tr.id === 'harp' || tr.id === 'xylophone') {
        ch.notes.forEach((n, ni) => a.playOrchestraNote(tr.id, n + tr.octOffset, tr.vol, 1.4, t0 + ni * 0.085));
      } else {
        ch.notes.slice(0, 3).forEach((n) => a.playOrchestraNote(tr.id, n + tr.octOffset, tr.vol, 2.1, t0));
      }
    });
  };

  return (
    <div className="w-full space-y-3 text-slate-100 select-none" onPointerDown={bootDrumSamples}>
      {/* 상단 3대 리얼 엔진 스위처 */}
      <div className="rounded-2xl bg-[#131720] border border-white/10 p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'drums', label: '리얼 드럼 킷 · 퀵 필인', icon: Zap },
            { id: 'metronome', label: '프로 메트로놈 · 보이스', icon: Mic },
            { id: 'orchestra', label: '풀 오케스트라 10악기', icon: Music }
          ].map((tb) => {
            const IC = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTab(tb.id)}
                className={`h-9 px-3.5 rounded-xl text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                  tab === tb.id ? 'bg-amber-400 text-slate-950 shadow-md' : 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
                }`}
              >
                <IC className="w-3.5 h-3.5" /> {tb.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono px-2">
          <span className={`px-2 py-0.5 rounded font-bold ${drumSampleCount > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-400'}`}>
            {drumSampleCount > 0 ? `REAL HD DRUMS (${drumSampleCount})` : 'HD SAMPLE READY'}
          </span>
          <span className="text-amber-300 font-bold">BPM {bpm} · KEY {NOTE_NAMES[(keyOffset + 120) % 12]}</span>
        </div>
      </div>

      {/* =====================================================================
          1. 실사 탑다운 어쿠스틱 드럼 킷 (브러시드 브론즈 심벌 · 코티드 드럼헤드 · 크롬 러그)
      ===================================================================== */}
      {tab === 'drums' && (
        <div className="rounded-2xl bg-[#131720] border border-white/10 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[14px] font-black text-amber-300">REAL ACOUSTIC DRUM KIT · STUDIO STAGE</div>
              <div className="text-[11px] text-slate-400">실제 어쿠스틱 드럼 킷 배치 · 브러시드 브론즈 심벌 & 코티드 헤드 멀티터치 연주</div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button type="button" onClick={() => runQuickFill('rlr_roll')} className="h-8 px-3 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-black cursor-pointer hover:bg-amber-500/30">
                RLR 16비트 탐 롤
              </button>
              <button type="button" onClick={() => runQuickFill('worship_buildup')} className="h-8 px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[11px] font-black cursor-pointer hover:bg-emerald-500/30">
                워십 크레센도 빌드업
              </button>
              <button type="button" onClick={() => runQuickFill('crash_stop')} className="h-8 px-3 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-300 text-[11px] font-black cursor-pointer hover:bg-rose-500/30">
                크래시 스톱!
              </button>
            </div>
          </div>

          {/* 실사 탑다운 어쿠스틱 드럼 SVG 스테이지 */}
          <div className="rounded-2xl bg-[radial-gradient(ellipse_at_center,#25221E_0%,#121318_70%,#0A0B0F_100%)] border border-white/10 p-2 sm:p-4 overflow-hidden">
            <svg viewBox="0 0 800 410" className="w-full max-w-[780px] mx-auto h-auto select-none" style={{ touchAction: 'none' }}>
              <defs>
                {/* 브러시드 브론즈 심벌 그라데이션 */}
                <radialGradient id="cymbalBronze" cx="42%" cy="38%" r="60%">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="28%" stopColor="#D99B26" />
                  <stop offset="68%" stopColor="#926012" />
                  <stop offset="100%" stopColor="#5C3A08" />
                </radialGradient>
                {/* 코티드 화이트 드럼헤드 (Remo Ambassador 느낌) */}
                <radialGradient id="drumHeadCoated" cx="46%" cy="44%" r="58%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="72%" stopColor="#E7E5E4" />
                  <stop offset="94%" stopColor="#C7C2BC" />
                  <stop offset="100%" stopColor="#A8A29E" />
                </radialGradient>
                {/* 블랙 베이스 킥 드럼 헤드 */}
                <radialGradient id="kickBlack" cx="50%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="#27272A" />
                  <stop offset="75%" stopColor="#121215" />
                  <stop offset="100%" stopColor="#050507" />
                </radialGradient>
                {/* 크롬 스탠드 하드웨어 */}
                <linearGradient id="chromePipe" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#64748B" />
                  <stop offset="50%" stopColor="#F1F5F9" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>
              </defs>

              {/* 드럼 러그(카펫) 원형 무대 그림자 */}
              <ellipse cx="400" cy="220" rx="340" ry="170" fill="rgba(0,0,0,0.45)" />

              {/* 크롬 스탠드 파이프 & 킥 페달 하드웨어 */}
              <g stroke="url(#chromePipe)" strokeWidth="6" strokeLinecap="round" opacity="0.75">
                <line x1="165" y1="118" x2="210" y2="215" />
                <line x1="635" y1="125" x2="590" y2="225" />
                <line x1="318" y1="158" x2="400" y2="170" />
                <line x1="482" y1="158" x2="400" y2="170" />
              </g>

              {/* 8개 리얼 드럼 & 심벌 피스 렌더링 */}
              {REAL_DRUM_PIECES.map((p) => {
                const isHit = Boolean(hitFlash[p.id]);
                const lugs = p.kind === 'drum' ? 8 : 0;
                return (
                  <g
                    key={p.id}
                    onPointerDown={(e) => { e.preventDefault(); triggerDrum(p.id, 0.92); }}
                    style={{
                      cursor: 'pointer',
                      transformOrigin: `${p.cx}px ${p.cy}px`,
                      transform: isHit ? 'scale(0.955)' : 'scale(1)',
                      transition: 'transform 70ms ease-out'
                    }}
                  >
                    {/* 타격 충격파 링 */}
                    {isHit && (
                      <circle cx={p.cx} cy={p.cy} r={p.r + 14} fill="none" stroke="#FBBF24" strokeWidth="4" opacity="0.85" />
                    )}

                    {/* 바닥 그림자 */}
                    <circle cx={p.cx + 4} cy={p.cy + 10} r={p.r} fill="rgba(0,0,0,0.55)" />

                    {p.kind === 'cymbal' && (
                      <>
                        <circle cx={p.cx} cy={p.cy} r={p.r} fill="url(#cymbalBronze)" stroke="#FDE68A" strokeWidth="1.8" />
                        {/* 심벌 선반 가공 미세 음구(Grooves) */}
                        <circle cx={p.cx} cy={p.cy} r={p.r * 0.78} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.9" />
                        <circle cx={p.cx} cy={p.cy} r={p.r * 0.56} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="0.9" />
                        {/* 심벌 벨 & 클러치 너트 */}
                        <circle cx={p.cx} cy={p.cy} r={p.r * 0.24} fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.2" />
                        <circle cx={p.cx} cy={p.cy} r={5.5} fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.5" />
                      </>
                    )}

                    {p.kind === 'kick' && (
                      <>
                        <rect x={p.cx - 88} y={p.cy - 42} width="176" height="92" rx="18" fill="#1C1917" stroke="#9A3412" strokeWidth="6" />
                        <circle cx={p.cx} cy={p.cy + 4} r={p.r * 0.72} fill="url(#kickBlack)" stroke="#D4AF37" strokeWidth="3.5" />
                        {/* 비터 패치 */}
                        <circle cx={p.cx} cy={p.cy + 4} r={14} fill="#27272A" stroke="#F59E0B" strokeWidth="1.5" />
                      </>
                    )}

                    {p.kind === 'drum' && (
                      <>
                        {/* 우드 쉘 & 크롬 후프 */}
                        <circle cx={p.cx} cy={p.cy} r={p.r + 5} fill={p.shell} stroke="#CBD5E1" strokeWidth="3.5" />
                        {/* 코티드 화이트 헤드 */}
                        <circle cx={p.cx} cy={p.cy} r={p.r - 2} fill="url(#drumHeadCoated)" stroke="#94A3B8" strokeWidth="1.2" />
                        {/* 8개 크롬 텐션 러그 */}
                        {Array.from({ length: lugs }).map((_, li) => {
                          const ang = (li / lugs) * Math.PI * 2;
                          const lx = p.cx + Math.cos(ang) * (p.r + 2);
                          const ly = p.cy + Math.sin(ang) * (p.r + 2);
                          return <circle key={li} cx={lx} cy={ly} r="3.2" fill="#E2E8F0" stroke="#334155" strokeWidth="0.8" />;
                        })}
                        {/* 중앙 스틱 타격 존 */}
                        <circle cx={p.cx} cy={p.cy} r={p.r * 0.28} fill="rgba(148,163,184,0.18)" />
                      </>
                    )}

                    {/* 라벨 */}
                    <text
                      x={p.cx}
                      y={p.cy + (p.kind === 'cymbal' ? p.r * 0.56 : 2)}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="900"
                      fill={p.kind === 'drum' ? '#1E293B' : '#FFFFFF'}
                      style={{ pointerEvents: 'none' }}
                    >
                      {p.label}
                    </text>
                    <text
                      x={p.cx}
                      y={p.cy + (p.kind === 'cymbal' ? p.r * 0.72 : 16)}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={p.kind === 'drum' ? '#475569' : 'rgba(255,255,255,0.82)'}
                      style={{ pointerEvents: 'none' }}
                    >
                      {p.sub}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* 보조 주법 3종 (오픈햇 · 크로스스틱 · 크래시 R) */}
            <div className="grid grid-cols-3 gap-2 max-w-[680px] mx-auto pt-2 pb-1">
              {[
                { id: 'hho', label: 'OPEN HI-HAT (오픈햇)' },
                { id: 'rim', label: 'CROSS STICK (발라드 림샷)' },
                { id: 'crashR', label: 'CRASH R (오른쪽 크래시)' }
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onPointerDown={() => triggerDrum(d.id, 0.88)}
                  className={`h-9 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-all ${
                    hitFlash[d.id] ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-white/[0.07] border-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* 드럼 마스터 이펙트 랙 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-black/30 border border-white/10 text-[11px]">
            <label className="space-y-1">
              <div className="flex justify-between font-bold"><span className="text-slate-300">어택 펀치 (Punch)</span><span className="font-mono text-amber-300">{Math.round(drumPunch * 100)}%</span></div>
              <input type="range" min={0} max={1} step={0.05} value={drumPunch} onChange={(e) => setDrumPunch(Number(e.target.value))} className="w-full accent-amber-400" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between font-bold"><span className="text-slate-300">홀 공간 리버브</span><span className="font-mono text-amber-300">{Math.round(drumReverb * 100)}%</span></div>
              <input type="range" min={0} max={0.85} step={0.05} value={drumReverb} onChange={(e) => setDrumReverb(Number(e.target.value))} className="w-full accent-amber-400" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between font-bold"><span className="text-slate-300">드럼 튜닝 피치</span><span className="font-mono text-amber-300">{drumPitch > 0 ? `+${drumPitch}` : drumPitch} 반음</span></div>
              <input type="range" min={-5} max={5} step={1} value={drumPitch} onChange={(e) => setDrumPitch(Number(e.target.value))} className="w-full accent-amber-400" />
            </label>
          </div>
        </div>
      )}

      {/* =====================================================================
          2. 프로 메트로놈 (음성 카운트 · TEMPO ANCHOR · 주일 셋리스트)
      ===================================================================== */}
      {tab === 'metronome' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-7 rounded-2xl bg-[#131720] border border-white/10 p-4 space-y-4">
            <div className="flex items-center justify-center gap-3 py-2">
              {Array.from({ length: beatsPerBar }, (_, i) => i + 1).map((b) => {
                const isAct = metroOn && metroBeat === b;
                return (
                  <div
                    key={b}
                    className={`w-12 h-12 rounded-full font-mono text-[18px] font-black flex items-center justify-center border-2 transition-all ${
                      isAct
                        ? b === 1
                          ? 'bg-orange-500 border-orange-300 text-white scale-110 shadow-[0_0_24px_rgba(249,115,22,0.85)]'
                          : 'bg-amber-400 border-amber-200 text-slate-950 scale-105'
                        : 'bg-white/[0.05] border-white/15 text-slate-400'
                    }`}
                  >
                    {b}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 rounded-2xl bg-black/40 border border-white/10 text-center">
                <div className="text-[10px] font-mono text-slate-400 mb-1">박자표</div>
                <div className="flex items-center justify-center gap-1">
                  {['4/4', '3/4', '6/8', '2/4'].map((sg) => (
                    <button key={sg} type="button" onClick={() => setTimeSig(sg)} className={`px-2.5 py-1 rounded-lg font-mono text-[12px] font-black cursor-pointer ${timeSig === sg ? 'bg-orange-500 text-white' : 'bg-white/10 text-slate-300'}`}>
                      {sg}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-black/40 border border-white/10 text-center">
                <div className="text-[10px] font-mono text-slate-400 mb-1">박자 쪼개기</div>
                <div className="flex items-center justify-center gap-1">
                  {[{ v: 1, l: '4분' }, { v: 2, l: '8분' }, { v: 4, l: '16분' }].map((sd) => (
                    <button key={sd.v} type="button" onClick={() => setSubDiv(sd.v)} className={`px-2.5 py-1 rounded-lg text-[11.5px] font-black cursor-pointer ${subDiv === sd.v ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'}`}>
                      {sd.l}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between gap-4">
              <button type="button" onClick={() => setBpm?.((b) => Math.max(40, b - 1))} className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-[20px] font-black cursor-pointer">-</button>
              <div className="text-center">
                <div className="font-mono text-[42px] font-black leading-none text-white">{bpm}</div>
                <div className="text-[10px] font-mono text-slate-400 mt-1">BPM</div>
              </div>
              <button type="button" onClick={() => setBpm?.((b) => Math.min(200, b + 1))} className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-[20px] font-black cursor-pointer">+</button>
            </div>

            <div className="grid grid-cols-12 gap-2">
              <button
                type="button"
                onClick={() => { metroStepRef.current = 0; setMetroOn((v) => !v); }}
                className={`col-span-7 h-12 rounded-2xl font-black text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer ${
                  metroOn ? 'bg-rose-500 text-white' : 'bg-orange-500 hover:bg-orange-400 text-white'
                }`}
              >
                {metroOn ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                <span>{metroOn ? '메트로놈 정지' : '메트로놈 재생'}</span>
              </button>
              <button
                type="button"
                onClick={handleTempoAnchor}
                className="col-span-5 h-12 rounded-2xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-400/50 text-orange-300 font-black text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> TEMPO ANCHOR (1박)
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-400">메트로놈 사운드 · 보이스 카운트</div>
              <div className="grid grid-cols-3 gap-1.5">
                {METRONOME_SOUNDS.map((ms) => (
                  <button
                    key={ms.id}
                    type="button"
                    onClick={() => setMetroSound(ms.id)}
                    className={`h-9 px-2 rounded-xl border text-[11px] font-bold truncate cursor-pointer ${
                      metroSound === ms.id ? 'bg-white text-slate-950 border-white font-black' : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {ms.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#131720] border border-white/10 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-[14px] font-black flex items-center gap-1.5 text-orange-300">
                  <ListMusic className="w-4 h-4" /> 주일 예배 셋리스트 (Sunday Set)
                </div>
                <span className="text-[10.5px] font-mono text-slate-400">{SUNDAY_SETLIST.length}곡</span>
              </div>
              <div className="space-y-2">
                {SUNDAY_SETLIST.map((song, idx) => {
                  const isAct = activeSetIdx === idx;
                  return (
                    <button
                      key={song.id}
                      type="button"
                      onClick={() => {
                        setActiveSetIdx(idx);
                        setBpm?.(song.bpm);
                        setTimeSig(song.sig);
                        toast(`[${song.title}] ${song.bpm} BPM (${song.sig}) 적용됨`);
                      }}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                        isAct ? 'bg-orange-500/20 border-orange-400' : 'bg-white/[0.04] border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-extrabold truncate">{idx + 1}. {song.title}</div>
                        <div className="text-[10.5px] font-mono text-slate-400">예비박 {song.countIn}마디 · {song.sig}</div>
                      </div>
                      <span className="font-mono text-[13px] font-black text-orange-300 shrink-0">{song.bpm} BPM</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10 text-[11px]">
              <label className="block space-y-1">
                <div className="flex justify-between font-bold"><span className="text-slate-300">클릭 볼륨</span><span className="font-mono text-orange-300">{Math.round(metroVol * 100)}%</span></div>
                <input type="range" min={0.1} max={1} step={0.05} value={metroVol} onChange={(e) => setMetroVol(Number(e.target.value))} className="w-full accent-orange-400" />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between font-bold"><span className="text-slate-300">클릭 피치</span><span className="font-mono text-orange-300">{metroPitch} 반음</span></div>
                <input type="range" min={-6} max={6} step={1} value={metroPitch} onChange={(e) => setMetroPitch(Number(e.target.value))} className="w-full accent-orange-400" />
              </label>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button type="button" onClick={() => { const nx = Math.max(0, activeSetIdx - 1); setActiveSetIdx(nx); setBpm?.(SUNDAY_SETLIST[nx].bpm); setTimeSig(SUNDAY_SETLIST[nx].sig); }} className="h-9 rounded-xl bg-white/10 hover:bg-white/15 font-bold inline-flex items-center justify-center gap-1 cursor-pointer"><ChevronLeft className="w-4 h-4" /> 이전 곡</button>
                <button type="button" onClick={() => { const nx = Math.min(SUNDAY_SETLIST.length - 1, activeSetIdx + 1); setActiveSetIdx(nx); setBpm?.(SUNDAY_SETLIST[nx].bpm); setTimeSig(SUNDAY_SETLIST[nx].sig); }} className="h-9 rounded-xl bg-white/10 hover:bg-white/15 font-bold inline-flex items-center justify-center gap-1 cursor-pointer">다음 곡 <ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          3. 풀 심포니 오케스트라 10종 악기 믹서 & 라이브 연주 덱
      ===================================================================== */}
      {tab === 'orchestra' && (
        <div className="rounded-2xl bg-[#131720] border border-white/10 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[14px] font-black text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> 풀 심포니 오케스트라 10종 악기 믹서
              </div>
              <div className="text-[11px] text-slate-400">바이올린 · 첼로 · 콘트라베이스 · 플룻 · 클라리넷 · 브라스 · 실로폰 · 팀파니 · 심벌즈 · 하프 실시간 믹싱</div>
            </div>
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-[11px]">
              <span className="font-bold text-slate-300">콘서트홀 리버브</span>
              <input type="range" min={0} max={0.9} step={0.05} value={orchReverb} onChange={(e) => setOrchReverb(Number(e.target.value))} className="w-24 accent-amber-400" />
              <span className="font-mono text-amber-300 font-black">{Math.round(orchReverb * 100)}%</span>
            </label>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {orchChords.map((ch, idx) => (
              <button
                key={ch.label}
                type="button"
                onPointerDown={() => playFullOrchestraChord(idx)}
                className={`h-14 rounded-2xl border flex flex-col items-center justify-center cursor-pointer transition-all active:scale-95 ${
                  orchChordIdx === idx ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-lg' : 'bg-white/[0.06] border-white/10 text-white hover:bg-white/10'
                }`}
              >
                <span className="font-mono text-[14px] font-black">{ch.keyName}</span>
                <span className="text-[10px] font-bold opacity-75">{ch.label.split(' ')[0]} 풀 합주</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {orchTracks.map((tr) => (
              <div key={tr.id} className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="w-2.5 h-8 rounded-full shrink-0" style={{ backgroundColor: tr.color }} />
                  <div className="min-w-0">
                    <div className="text-[12px] font-extrabold truncate">{tr.name}</div>
                    <div className="text-[9.5px] font-mono text-slate-400">{tr.family} · {Math.round(tr.vol * 100)}%</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onPointerDown={() => getAudio().playOrchestraNote(tr.id, orchChords[orchChordIdx].root + tr.octOffset, tr.vol, 1.4)} className="h-7 px-2 rounded-lg bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-[10px] font-black cursor-pointer">시연</button>
                  <button type="button" onClick={() => setOrchTracks((prev) => prev.map((x) => (x.id === tr.id ? { ...x, mute: !x.mute } : x)))} className={`w-7 h-7 rounded-lg text-[10.5px] font-black cursor-pointer ${tr.mute ? 'bg-rose-500 text-white' : 'bg-white/10 text-slate-300'}`}>M</button>
                  <button type="button" onClick={() => setOrchTracks((prev) => prev.map((x) => (x.id === tr.id ? { ...x, solo: !x.solo } : x)))} className={`w-7 h-7 rounded-lg text-[10.5px] font-black cursor-pointer ${tr.solo ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'}`}>S</button>
                </div>
                <div className="w-20 sm:w-24 flex items-center gap-1 shrink-0">
                  {tr.mute ? <VolumeX className="w-3.5 h-3.5 text-slate-500" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                  <input type="range" min={0} max={1} step={0.02} value={tr.vol} onChange={(e) => setOrchTracks((prev) => prev.map((x) => (x.id === tr.id ? { ...x, vol: Number(e.target.value) } : x)))} className="w-full accent-amber-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
