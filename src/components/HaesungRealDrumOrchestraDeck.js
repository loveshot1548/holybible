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
  Mic,
  Upload,
  Sliders
} from 'lucide-react';
import {
  ACOUSTIC_DRUM_PIECES,
  SEQUENCER_DRUM_LANES,
  WORSHIP_DRUM_GROOVES_32,
  createEmptyAcousticGrid,
  haesungRealDrums,
  InteractiveDrumNotationStaff
} from './HaesungRealAcousticDrumEngine';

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

// ★ v2 겹침 0% 실사 탑다운 12피스 어쿠스틱 드럼 킷 SVG 좌표 (920×455 · 킥/페달/크래쉬R/라이드벨 완비!)
const REAL_DRUM_PIECES = [
  { id: 'crashL', kind: 'cymbal', cx: 155, cy: 108, r: 78, label: 'CRASH L', sub: '크래쉬 심벌' },
  { id: 'ride', kind: 'ride', cx: 695, cy: 122, r: 84, label: 'RIDE', sub: '라이드 심벌' },
  { id: 'crashR', kind: 'cymbal', cx: 836, cy: 222, r: 66, label: 'CRASH R', sub: '크래쉬 R' },
  { id: 'hhc', kind: 'cymbal', cx: 108, cy: 262, r: 62, label: 'HI-HAT', sub: '하이햇' },
  { id: 'hhp', kind: 'pedal', cx: 118, cy: 386, w: 68, h: 46, label: 'HH PEDAL', sub: '하이햇페달' },
  { id: 'tomH', kind: 'drum', cx: 365, cy: 126, r: 58, shell: '#9A3412', label: 'HIGH TOM 1', sub: '하이탐탐1' },
  { id: 'tomM', kind: 'drum', cx: 522, cy: 126, r: 64, shell: '#7C2D12', label: 'MID TOM 2', sub: '미들탐탐2' },
  { id: 'kick', kind: 'kick', cx: 444, cy: 264, r: 76, label: 'KICK · BASS', sub: '킥, 베이스' },
  { id: 'snare', kind: 'snare', cx: 268, cy: 312, r: 72, shell: '#64748B', label: 'SNARE', sub: '스네어' },
  { id: 'tomF', kind: 'drum', cx: 642, cy: 312, r: 78, shell: '#7C2D12', label: 'LOW TOM 3', sub: '로우탐탐3' }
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
  const [drumSampleInfo, setDrumSampleInfo] = useState(() => haesungRealDrums.getSampleSummary());
  const [drumPunch, setDrumPunch] = useState(0.72);
  const [drumReverb, setDrumReverb] = useState(0.32);
  const [drumPitch, setDrumPitch] = useState(0);
  const [drumView, setDrumView] = useState('kit');
  const [seqSteps, setSeqSteps] = useState(32);
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [seqCurStep, setSeqCurStep] = useState(-1);
  const [seqGrid, setSeqGrid] = useState(() => WORSHIP_DRUM_GROOVES_32[0].grid);
  const [showMixerRack, setShowMixerRack] = useState(false);
  const [pieceVols, setPieceVols] = useState(() => {
    const m = {};
    ACOUSTIC_DRUM_PIECES.forEach((p) => { m[p.id] = 100; });
    return m;
  });
  const drumUploadRef = useRef(null);
  const seqGridRef = useRef(seqGrid);
  seqGridRef.current = seqGrid;
  const seqStepsRef = useRef(seqSteps);
  seqStepsRef.current = seqSteps;
  const seqOptsRef = useRef({ bpm, drumPunch, drumReverb, drumPitch });
  seqOptsRef.current = { bpm, drumPunch, drumReverb, drumPitch };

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

  useEffect(() => {
    const unsub = haesungRealDrums.subscribe((info) => setDrumSampleInfo(info));
    haesungRealDrums.loadStudioSamples(false).then((info) => setDrumSampleInfo(info));
    return unsub;
  }, []);

  const bootDrumSamples = useCallback(() => {
    haesungRealDrums.loadStudioSamples(false).then((info) => setDrumSampleInfo(info));
  }, []);

  const flashPieceVisual = useCallback((piece) => {
    setHitFlash((prev) => ({ ...prev, [piece]: Date.now() }));
    setTimeout(() => {
      setHitFlash((prev) => {
        const next = { ...prev };
        delete next[piece];
        return next;
      });
    }, 160);
  }, []);

  const triggerDrum = useCallback((piece, vol = 0.92, when = 0) => {
    haesungRealDrums.setReverbLevel(drumReverb);
    haesungRealDrums.hit(piece, { vol, punch: drumPunch, pitch: drumPitch, when });
    flashPieceVisual(piece);
  }, [drumReverb, drumPunch, drumPitch, flashPieceVisual]);

  const runQuickFill = (kind) => {
    haesungRealDrums.setReverbLevel(drumReverb);
    haesungRealDrums.playQuickFill(kind, bpm, { punch: drumPunch, pitch: drumPitch }, flashPieceVisual);
    const names = {
      rlr_roll: 'RLR 16비트 탐 롤 필인 실행!',
      worship_buildup: '워십 크레센도 빌드업 실행!',
      crash_stop: '크래시 스톱! (킥 + 좌/우 크래쉬)',
      tom_cascade: '스네어 → 탐1·2·3 하강 필인 실행!',
      triplet_fill: '셋잇단(트리플렛) 워십 필인 실행!',
      ballad_rim_break: '발라드 림샷 + 하이햇페달 브레이크 실행!'
    };
    toast(names[kind] || '드럼 필인 실행!');
  };

  useEffect(() => {
    if (tab !== 'drums') return undefined;
    const onKeyDown = (e) => {
      if (e.repeat) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      const hit = ACOUSTIC_DRUM_PIECES.find((p) => p.key.toLowerCase() === k || p.altKey === k);
      if (hit) {
        e.preventDefault();
        triggerDrum(hit.id, 0.94);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, triggerDrum]);

  useEffect(() => {
    if (!seqPlaying) {
      setSeqCurStep(-1);
      return undefined;
    }
    const ctx = haesungRealDrums.ensure();
    if (!ctx) return undefined;
    let nextTime = ctx.currentTime + 0.04;
    let counter = 0;

    const iv = setInterval(() => {
      const { bpm: curBpm, drumPunch: p, drumReverb: r, drumPitch: pt } = seqOptsRef.current;
      const totalSteps = seqStepsRef.current || 32;
      const stepDur = 60 / Math.max(45, curBpm) / 4;
      haesungRealDrums.setReverbLevel(r);

      while (nextTime < ctx.currentTime + 0.11) {
        const sIdx = counter % totalSteps;
        const gNow = seqGridRef.current;
        const hitIds = [];
        SEQUENCER_DRUM_LANES.forEach((lane) => {
          if (gNow?.[lane.id]?.[sIdx]) {
            const vel = sIdx % 4 === 0 ? 0.94 : sIdx % 2 === 0 ? 0.78 : 0.66;
            haesungRealDrums.hit(lane.id, { vol: vel, punch: p, pitch: pt, when: nextTime });
            hitIds.push(lane.id);
          }
        });
        const delayMs = Math.max(0, (nextTime - ctx.currentTime) * 1000);
        setTimeout(() => {
          setSeqCurStep(sIdx);
          hitIds.forEach((id) => flashPieceVisual(id));
        }, delayMs);

        nextTime += stepDur;
        counter += 1;
      }
    }, 25);

    return () => clearInterval(iv);
  }, [seqPlaying, flashPieceVisual]);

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
          <span className={`px-2 py-0.5 rounded font-bold ${drumSampleInfo.totalLoaded > 0 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35' : 'bg-white/10 text-slate-400'}`}>
            {drumSampleInfo.totalLoaded > 0
              ? `HD REAL DRUMS (${drumSampleInfo.totalLoaded}/${drumSampleInfo.totalPieces}${drumSampleInfo.localCount > 0 ? ' · LOCAL' : ''})`
              : 'STUDIO DSP READY'}
          </span>
          <span className="text-amber-300 font-bold">BPM {bpm} · KEY {NOTE_NAMES[(keyOffset + 120) % 12]}</span>
        </div>
      </div>

      {/* =====================================================================
          1. 실사 탑다운 어쿠스틱 드럼 킷 (브러시드 브론즈 심벌 · 코티드 드럼헤드 · 크롬 러그)
      ===================================================================== */}
      {tab === 'drums' && (
        <div className="rounded-2xl bg-[#131720] border border-white/10 p-3.5 sm:p-4 space-y-3.5">
          <input
            ref={drumUploadRef}
            type="file"
            accept="audio/*,.wav,.mp3,.ogg"
            multiple
            className="hidden"
            onChange={async (e) => {
              const cnt = await haesungRealDrums.loadCustomFiles(e.target.files);
              e.target.value = '';
              if (cnt > 0) toast(`커스텀 스튜디오 HD 드럼 샘플 ${cnt}개 장착 완료!`);
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[14px] font-black text-amber-300">REAL ACOUSTIC DRUM KIT · 14-PIECE STUDIO STAGE</div>
              <div className="text-[11px] text-slate-400">
                실사 14피스 배치 (킥·스네어·림샷·하이햇/페달·탐1·2·3·크래쉬L/R·라이드/벨) · 실시간 5선 드럼 악보 · 하이햇 초크
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="inline-flex p-0.5 rounded-xl bg-black/40 border border-white/10 text-[10.5px] font-black">
                {[
                  { id: 'kit', l: '실사 드럼킷' },
                  { id: 'pads', l: '14칸 라이브 패드' },
                  { id: 'seq', l: `${seqSteps}칸 시퀀서` }
                ].map((vw) => (
                  <button
                    key={vw.id}
                    type="button"
                    onClick={() => setDrumView(vw.id)}
                    className={`h-7 px-2.5 rounded-lg cursor-pointer transition-colors ${drumView === vw.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'}`}
                  >
                    {vw.l}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => drumUploadRef.current?.click()}
                className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                title="내 PC의 실사 WAV/MP3 드럼 샘플을 바로 불러옵니다 (Download_RealDrum_HD_Samples.bat으로 14종 일괄 설치 가능)"
              >
                <Upload className="w-3.5 h-3.5 text-amber-300" /> 내 WAV 로드
              </button>
              <button
                type="button"
                onClick={() => setShowMixerRack((v) => !v)}
                className={`h-8 px-2.5 rounded-xl border text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer ${showMixerRack ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-white/5 border-white/15 text-slate-200'}`}
              >
                <Sliders className="w-3.5 h-3.5" /> 킷 믹서
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'rlr_roll', l: 'RLR 16비트 탐 롤', cls: 'bg-amber-500/20 border-amber-400/50 text-amber-300' },
              { id: 'worship_buildup', l: '워십 크레센도 빌드업', cls: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300' },
              { id: 'tom_cascade', l: '탐1·2·3 하강 필인', cls: 'bg-orange-500/20 border-orange-400/50 text-orange-300' },
              { id: 'triplet_fill', l: '셋잇단 필인', cls: 'bg-sky-500/20 border-sky-400/50 text-sky-300' },
              { id: 'ballad_rim_break', l: '발라드 림샷 브레이크', cls: 'bg-violet-500/20 border-violet-400/50 text-violet-300' },
              { id: 'crash_stop', l: '크래시 스톱!', cls: 'bg-rose-500/20 border-rose-400/50 text-rose-300' }
            ].map((fl) => (
              <button
                key={fl.id}
                type="button"
                onClick={() => runQuickFill(fl.id)}
                className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-black cursor-pointer hover:brightness-110 active:scale-95 transition-all ${fl.cls}`}
              >
                {fl.l}
              </button>
            ))}
          </div>

          {drumView === 'kit' && (
            <div className="rounded-2xl bg-[radial-gradient(ellipse_at_center,#25221E_0%,#121318_70%,#0A0B0F_100%)] border border-white/10 p-2 sm:p-4 overflow-hidden space-y-2.5">
              <svg viewBox="0 0 920 455" className="w-full max-w-[880px] mx-auto h-auto select-none" style={{ touchAction: 'none' }}>
                <defs>
                  <radialGradient id="cymbalBronze" cx="42%" cy="38%" r="60%">
                    <stop offset="0%" stopColor="#FEF08A" />
                    <stop offset="28%" stopColor="#D99B26" />
                    <stop offset="68%" stopColor="#926012" />
                    <stop offset="100%" stopColor="#5C3A08" />
                  </radialGradient>
                  <radialGradient id="drumHeadCoated" cx="46%" cy="44%" r="58%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="72%" stopColor="#E7E5E4" />
                    <stop offset="94%" stopColor="#C7C2BC" />
                    <stop offset="100%" stopColor="#A8A29E" />
                  </radialGradient>
                  <radialGradient id="kickBlack" cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor="#27272A" />
                    <stop offset="75%" stopColor="#121215" />
                    <stop offset="100%" stopColor="#050507" />
                  </radialGradient>
                  <linearGradient id="chromePipe" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#64748B" />
                    <stop offset="50%" stopColor="#F1F5F9" />
                    <stop offset="100%" stopColor="#475569" />
                  </linearGradient>
                </defs>

                <ellipse cx="460" cy="245" rx="400" ry="188" fill="rgba(0,0,0,0.45)" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />

                <g stroke="url(#chromePipe)" strokeWidth="6" strokeLinecap="round" opacity="0.72">
                  <line x1="155" y1="108" x2="195" y2="215" />
                  <line x1="695" y1="122" x2="660" y2="235" />
                  <line x1="836" y1="222" x2="735" y2="280" />
                  <line x1="108" y1="262" x2="118" y2="365" />
                  <line x1="365" y1="126" x2="444" y2="210" />
                  <line x1="522" y1="126" x2="444" y2="210" />
                </g>

                {REAL_DRUM_PIECES.map((p) => {
                  const isHit = Boolean(hitFlash[p.id]);
                  const isBellHit = p.kind === 'ride' && Boolean(hitFlash.rideBell);
                  const isRimHit = p.kind === 'snare' && Boolean(hitFlash.rim);
                  const lugs = (p.kind === 'drum' || p.kind === 'snare') ? 8 : 0;

                  if (p.kind === 'pedal') {
                    return (
                      <g
                        key={p.id}
                        onPointerDown={(e) => { e.preventDefault(); triggerDrum('hhp', 0.90); }}
                        style={{
                          cursor: 'pointer',
                          transformOrigin: `${p.cx}px ${p.cy}px`,
                          transform: isHit ? 'scale(0.93)' : 'scale(1)',
                          transition: 'transform 65ms ease-out'
                        }}
                      >
                        {isHit && <rect x={p.cx - p.w / 2 - 6} y={p.cy - p.h / 2 - 6} width={p.w + 12} height={p.h + 12} rx="14" fill="none" stroke="#FBBF24" strokeWidth="3.5" />}
                        <rect x={p.cx - p.w / 2} y={p.cy - p.h / 2} width={p.w} height={p.h} rx="10" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2.5" />
                        <line x1={p.cx - 18} y1={p.cy - 10} x2={p.cx + 18} y2={p.cy - 10} stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
                        <line x1={p.cx - 18} y1={p.cy - 2} x2={p.cx + 18} y2={p.cy - 2} stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
                        <text x={p.cx} y={p.cy + 14} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FDE68A" style={{ pointerEvents: 'none' }}>{p.sub}</text>
                      </g>
                    );
                  }

                  return (
                    <g
                      key={p.id}
                      onPointerDown={(e) => { e.preventDefault(); triggerDrum(p.id, 0.94); }}
                      style={{
                        cursor: 'pointer',
                        transformOrigin: `${p.cx}px ${p.cy}px`,
                        transform: isHit ? 'scale(0.955)' : 'scale(1)',
                        transition: 'transform 65ms ease-out'
                      }}
                    >
                      {(isHit || isBellHit || isRimHit) && (
                        <circle cx={p.cx} cy={p.cy} r={p.r + 13} fill="none" stroke={isRimHit ? '#FB7185' : '#FBBF24'} strokeWidth="4" opacity="0.88" />
                      )}

                      <circle cx={p.cx + 4} cy={p.cy + 10} r={p.r} fill="rgba(0,0,0,0.55)" />

                      {(p.kind === 'cymbal' || p.kind === 'ride') && (
                        <>
                          <circle cx={p.cx} cy={p.cy} r={p.r} fill="url(#cymbalBronze)" stroke="#FDE68A" strokeWidth="1.8" />
                          <circle cx={p.cx} cy={p.cy} r={p.r * 0.78} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.9" />
                          <circle cx={p.cx} cy={p.cy} r={p.r * 0.56} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="0.9" />
                          <circle
                            cx={p.cx}
                            cy={p.cy}
                            r={p.r * 0.27}
                            fill={isBellHit ? '#FEF08A' : '#F59E0B'}
                            stroke="#FEF3C7"
                            strokeWidth="1.4"
                            onPointerDown={p.kind === 'ride' ? (e) => { e.stopPropagation(); e.preventDefault(); triggerDrum('rideBell', 0.94); } : undefined}
                          />
                          <circle cx={p.cx} cy={p.cy} r={5.5} fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.5" style={{ pointerEvents: 'none' }} />
                          {p.kind === 'ride' && (
                            <text x={p.cx} y={p.cy - p.r * 0.34} textAnchor="middle" fontSize="9" fontWeight="900" fill="#FEF3C7" style={{ pointerEvents: 'none' }}>BELL</text>
                          )}
                        </>
                      )}

                      {p.kind === 'kick' && (
                        <>
                          <rect x={p.cx - 86} y={p.cy - 64} width="172" height="128" rx="22" fill="#1C1917" stroke="#B45309" strokeWidth="5" />
                          <circle cx={p.cx} cy={p.cy} r={p.r * 0.78} fill="url(#kickBlack)" stroke="#D4AF37" strokeWidth="3.5" />
                          <rect x={p.cx - 22} y={p.cy + 58} width="44" height="58" rx="8" fill="#334155" stroke="#E2E8F0" strokeWidth="2.2" />
                          <line x1={p.cx} y1={p.cy + 14} x2={p.cx} y2={p.cy + 62} stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
                          <circle cx={p.cx} cy={p.cy + 8} r={13} fill="#27272A" stroke="#38BDF8" strokeWidth="2" />
                        </>
                      )}

                      {(p.kind === 'drum' || p.kind === 'snare') && (
                        <>
                          <circle
                            cx={p.cx}
                            cy={p.cy}
                            r={p.r + 7}
                            fill={p.shell}
                            stroke={isRimHit ? '#FB7185' : '#CBD5E1'}
                            strokeWidth="4.5"
                            onPointerDown={p.kind === 'snare' ? (e) => { e.stopPropagation(); e.preventDefault(); triggerDrum('rim', 0.90); } : undefined}
                          />
                          <circle cx={p.cx} cy={p.cy} r={p.r - 2} fill="url(#drumHeadCoated)" stroke="#94A3B8" strokeWidth="1.2" />
                          {Array.from({ length: lugs }).map((_, li) => {
                            const ang = (li / lugs) * Math.PI * 2;
                            return <circle key={li} cx={p.cx + Math.cos(ang) * (p.r + 3)} cy={p.cy + Math.sin(ang) * (p.r + 3)} r="3.2" fill="#E2E8F0" stroke="#334155" strokeWidth="0.8" style={{ pointerEvents: 'none' }} />;
                          })}
                          <circle cx={p.cx} cy={p.cy} r={p.r * 0.28} fill="rgba(148,163,184,0.18)" style={{ pointerEvents: 'none' }} />
                          {p.kind === 'snare' && (
                            <text x={p.cx} y={p.cy - p.r + 16} textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#64748B" style={{ pointerEvents: 'none' }}>RIM (테두리)</text>
                          )}
                        </>
                      )}

                      <text
                        x={p.cx}
                        y={p.cy + (p.kind === 'cymbal' || p.kind === 'ride' ? p.r * 0.56 : p.kind === 'kick' ? -18 : 2)}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="900"
                        fill={(p.kind === 'drum' || p.kind === 'snare') ? '#1E293B' : '#FFFFFF'}
                        style={{ pointerEvents: 'none' }}
                      >
                        {p.label}
                      </text>
                      <text
                        x={p.cx}
                        y={p.cy + (p.kind === 'cymbal' || p.kind === 'ride' ? p.r * 0.74 : p.kind === 'kick' ? -3 : 17)}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="800"
                        fill={(p.kind === 'drum' || p.kind === 'snare') ? '#475569' : 'rgba(255,255,255,0.88)'}
                        style={{ pointerEvents: 'none' }}
                      >
                        {p.sub}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-[820px] mx-auto pt-1">
                {[
                  { id: 'hho', label: 'OPEN HI-HAT (오픈햇 · 5)' },
                  { id: 'hhp', label: 'HH PEDAL (하이햇 페달 · 6)' },
                  { id: 'rim', label: 'CROSS STICK (림샷 · 3)' },
                  { id: 'clap', label: 'WORSHIP CLAP (클랩 · W)' }
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); triggerDrum(d.id, 0.90); }}
                    className={`h-9 rounded-xl border text-[10.5px] font-extrabold cursor-pointer transition-all ${
                      hitFlash[d.id] ? 'bg-amber-400 text-slate-950 border-amber-300 scale-[0.97]' : 'bg-white/[0.07] border-white/10 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {drumView === 'pads' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 p-2.5 rounded-2xl bg-black/35 border border-white/10">
              {ACOUSTIC_DRUM_PIECES.map((p) => {
                const isHit = Boolean(hitFlash[p.id]);
                const hasSample = Boolean(drumSampleInfo.loadedIds?.includes(p.id));
                return (
                  <button
                    key={p.id}
                    type="button"
                    style={{ touchAction: 'none' }}
                    onPointerDown={(e) => { e.preventDefault(); triggerDrum(p.id, 0.94); }}
                    className={`h-22 py-3 px-2 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all select-none relative ${
                      isHit ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.55)]' : 'bg-[#171C28] hover:bg-[#1F2636] border-white/10 text-white'
                    }`}
                  >
                    <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${hasSample ? 'bg-emerald-400' : 'bg-slate-600'}`} title={hasSample ? 'HD 실사 샘플 로드됨' : '물리 어쿠스틱 DSP'} />
                    <span className="text-[11.5px] font-mono font-black leading-none">{p.label}</span>
                    <span className={`text-[10.5px] font-bold ${isHit ? 'text-slate-900' : 'text-slate-300'}`}>{p.ko}</span>
                    <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${isHit ? 'bg-black/15 text-slate-950' : 'bg-black/40 text-amber-300'}`}>KEY {p.key}</span>
                  </button>
                );
              })}
            </div>
          )}

          {drumView === 'seq' && (
            <div className="p-3 rounded-2xl bg-black/35 border border-white/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSeqPlaying((v) => !v)}
                    className={`h-8 px-3.5 rounded-xl font-black text-[11.5px] inline-flex items-center gap-1.5 cursor-pointer ${seqPlaying ? 'bg-rose-600 text-white' : 'bg-emerald-500 text-slate-950'}`}
                  >
                    {seqPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    {seqPlaying ? '정지' : '드럼 루프 재생'}
                  </button>
                  <div className="inline-flex p-0.5 rounded-lg bg-black/50 border border-white/10 text-[10.5px] font-mono font-black">
                    {[16, 32].map((n) => (
                      <button key={n} type="button" onClick={() => setSeqSteps(n)} className={`h-7 px-2.5 rounded cursor-pointer ${seqSteps === n ? 'bg-amber-400 text-slate-950' : 'text-slate-300'}`}>
                        {n}칸 ({n / 16}마디)
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSeqGrid(createEmptyAcousticGrid(32))}
                    className="h-8 px-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> 비우기
                  </button>
                </div>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {WORSHIP_DRUM_GROOVES_32.map((gr) => (
                    <button
                      key={gr.id}
                      type="button"
                      onClick={() => {
                        setSeqGrid(gr.grid);
                        if (typeof setBpm === 'function') setBpm(gr.bpm);
                        toast(`[${gr.label}] 32칸 워십 패턴 로드 (${gr.bpm} BPM)`);
                      }}
                      className="h-7 px-2 rounded-lg bg-white/[0.06] hover:bg-white/15 border border-white/10 text-[10px] font-bold whitespace-nowrap cursor-pointer"
                    >
                      {gr.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto pb-1">
                <div style={{ minWidth: seqSteps === 32 ? '880px' : '540px' }} className="space-y-1">
                  {SEQUENCER_DRUM_LANES.map((lane) => (
                    <div key={lane.id} className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onPointerDown={(e) => { e.preventDefault(); triggerDrum(lane.id, 0.90); }}
                        className="w-24 h-6 px-2 rounded bg-white/[0.07] hover:bg-white/15 border border-white/10 text-[9.5px] font-mono font-bold text-left truncate shrink-0 cursor-pointer"
                      >
                        {lane.ko}
                      </button>
                      <div className="flex-1 grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${seqSteps}, minmax(0, 1fr))` }}>
                        {Array.from({ length: seqSteps }).map((_, sIdx) => {
                          const on = Boolean(seqGrid[lane.id]?.[sIdx]);
                          const isNow = seqPlaying && seqCurStep === sIdx;
                          return (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => {
                                setSeqGrid((prev) => {
                                  const row = [...(prev[lane.id] || Array(32).fill(false))];
                                  row[sIdx] = !row[sIdx];
                                  return { ...prev, [lane.id]: row };
                                });
                              }}
                              style={on ? { backgroundColor: lane.color, borderColor: lane.color } : undefined}
                              className={`h-6 rounded-[4px] border cursor-pointer transition-all ${isNow ? 'ring-2 ring-white scale-105 z-10' : ''} ${
                                !on ? (sIdx % 16 === 0 ? 'bg-white/15 border-white/25' : sIdx % 4 === 0 ? 'bg-white/10 border-white/15' : 'bg-white/[0.03] border-white/10') : ''
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <InteractiveDrumNotationStaff
            hitFlash={hitFlash}
            onHitPiece={(id) => triggerDrum(id, 0.92)}
          />

          {showMixerRack && (
            <div className="p-3 rounded-xl bg-black/40 border border-sky-400/30 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-black text-sky-300">
                <span>14피스 개별 드럼 볼륨 믹서 (좌우 스테레오 팬 자동 배치)</span>
                <span className="text-[10px] font-mono text-slate-400">로컬 HD 설치: Download_RealDrum_HD_Samples.bat</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-[10px]">
                {ACOUSTIC_DRUM_PIECES.map((p) => (
                  <label key={p.id} className="p-2 rounded-lg bg-white/[0.04] border border-white/10 space-y-1">
                    <div className="flex justify-between font-bold">
                      <span className="truncate">{p.ko}</span>
                      <span className="font-mono text-amber-300">{pieceVols[p.id] ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={125}
                      value={pieceVols[p.id] ?? 100}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setPieceVols((prev) => ({ ...prev, [p.id]: v }));
                        haesungRealDrums.setPieceMix(p.id, { vol: v / 100 });
                      }}
                      className="w-full accent-sky-400"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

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
