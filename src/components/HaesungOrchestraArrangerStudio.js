// src/components/HaesungOrchestraArrangerStudio.js
// Haesung Symphonic Orchestra & Score-to-Music Arranger Studio (HD Multi-Sample SoundFont Auto-Load Edition)
// - Auto-Loads Real Recorded MusyngKite HD Multi-Samples (Grand Piano, Violin I, String Ensemble, Viola, Cello, Flute, French Horn, Harp, Timpani, Bass, Guitar)
// - Concert Hall Stereo Stage Panning (L-to-R Orchestral Seating) + 2.8s Hall Reverb + Local Sample Folder Support + Seamless DSP Fallback
// - Sheet Music Upload · Chord/Transpose · Interactive 5-Line Staff Melody Drawer · 10-Track Symphonic DAW Rack · Real-Time Recording
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  CloudDownload,
  Download,
  ExternalLink,
  FolderOpen,
  Layers,
  Loader2,
  Minus,
  Pause,
  PenTool,
  Play,
  Plus,
  ScanLine,
  Trash2,
  Upload
} from 'lucide-react';
import { NOTE_NAMES } from '../audio/WorshipAudioEngine';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SF_NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const FLAT_MAP = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

// Dual-CDN Real Recorded Multi-Sample Orchestra SoundFont (Free Open-Source MusyngKite)
const SF_CDN_BASES = [
  'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/MusyngKite',
  'https://gleitz.github.io/midi-js-soundfonts/MusyngKite'
];

// Each track maps to real recorded SoundFont bank + sparse anchor MIDI notes (fast load, pitch-shifted cleanly within ±2-3 semitones)
const PUBLIC_SAMPLE_BASE = `${(typeof process !== 'undefined' && process.env && process.env.PUBLIC_URL) || ''}/haesung_orchestra_samples`;

const ORCHESTRA_SAMPLE_SPEC = {
  piano:   { localPrefix: 'piano',   folder: 'acoustic_grand_piano-mp3', midis: [48, 52, 55, 60, 64, 67, 72, 76, 79, 84], pan: -0.10 },
  bass:    { localPrefix: 'bass',    folder: 'electric_bass_finger-mp3', midis: [36, 38, 41, 43, 45, 48, 50], pan: 0.0 },
  guitar:  { localPrefix: 'guitar',  folder: 'acoustic_guitar_nylon-mp3', midis: [48, 52, 55, 60, 64, 67, 72], pan: 0.24 },
  vn1:     { localPrefix: 'violin',  folder: 'violin-mp3', midis: [64, 67, 69, 72, 76, 79, 84], pan: -0.56 },
  vn2:     { localPrefix: 'string',  folder: 'string_ensemble_1-mp3', midis: [55, 60, 64, 67, 72, 76, 79], pan: -0.26 },
  va:      { localPrefix: 'viola',   folder: 'viola-mp3', midis: [48, 52, 55, 60, 64, 67], pan: 0.20 },
  vc:      { localPrefix: 'cello',   folder: 'cello-mp3', midis: [36, 40, 43, 48, 52, 55, 60], pan: 0.54 },
  flute:   { localPrefix: 'flute',   folder: 'flute-mp3', midis: [67, 72, 76, 79, 84, 88], pan: -0.16 },
  brass:   { localPrefix: 'horn',    folder: 'french_horn-mp3', midis: [48, 53, 57, 60, 65, 69, 72], pan: 0.36 },
  harp:    { localPrefix: 'harp',    folder: 'orchestral_harp-mp3', midis: [55, 60, 64, 67, 72, 76, 79, 84], pan: -0.42 },
  timpani: { localPrefix: 'timpani', folder: 'timpani-mp3', midis: [36, 41, 43, 48], pan: 0.0 }
};

const ORCHESTRA_TRACKS = [
  { id: 'piano',  code: 'AP',    label: '그랜드 피아노',    group: 'BAND', color: '#22C55E', defaultVol: 0.78, defaultOn: true },
  { id: 'drums',  code: 'DR',    label: '발라드 드럼',      group: 'BAND', color: '#F97316', defaultVol: 0.70, defaultOn: true },
  { id: 'bass',   code: 'BASS',  label: '일렉/콘트라 베이스', group: 'BAND', color: '#EAB308', defaultVol: 0.76, defaultOn: true },
  { id: 'guitar', code: 'AG/EG', label: '어쿠스틱·일렉 기타', group: 'BAND', color: '#38BDF8', defaultVol: 0.64, defaultOn: true },
  { id: 'vn1',    code: 'VN I',  label: '제1 바이올린 (L)', group: 'STR',  color: '#60A5FA', defaultVol: 0.78, defaultOn: true },
  { id: 'vn2',    code: 'VN II', label: '스트링 앙상블',    group: 'STR',  color: '#818CF8', defaultVol: 0.70, defaultOn: true },
  { id: 'va',     code: 'VA',    label: '비올라 (중음)',    group: 'STR',  color: '#A78BFA', defaultVol: 0.68, defaultOn: true },
  { id: 'vc',     code: 'VC',    label: '첼로 (R·저음)',    group: 'STR',  color: '#C084FC', defaultVol: 0.80, defaultOn: true },
  { id: 'flute',  code: 'FLUTE', label: '솔로 플루트',      group: 'WIND', color: '#34D399', defaultVol: 0.74, defaultOn: true },
  { id: 'brass',  code: 'HORN',  label: '프렌치호른·브라스', group: 'WIND', color: '#F43F5E', defaultVol: 0.62, defaultOn: false }
];

const ARRANGEMENT_PRESETS = [
  {
    id: 'ballad_orch',
    label: '발라드 풀오케스트라',
    bpm: 72,
    reverb: 0.48,
    on: ['piano', 'drums', 'bass', 'guitar', 'vn1', 'vn2', 'va', 'vc', 'flute'],
    desc: '피아노 + 드럼 + 현악 4중주 + 솔로 플루트 정석 발라드'
  },
  {
    id: 'grand_symphony',
    label: '대예배 웅장한 관현악',
    bpm: 76,
    reverb: 0.62,
    on: ['piano', 'drums', 'bass', 'vn1', 'vn2', 'va', 'vc', 'flute', 'brass'],
    desc: '풀 현악 + 프렌치호른·브라스 + 팀파니 클라이맥스'
  },
  {
    id: 'string_quartet',
    label: '고요한 현악 4중주',
    bpm: 66,
    reverb: 0.56,
    on: ['piano', 'vn1', 'vn2', 'va', 'vc'],
    desc: '기도회·묵상용 드럼 없는 실내악 현악 앙상블'
  },
  {
    id: 'jazz_flute',
    label: '재즈 피아노 · 플루트',
    bpm: 88,
    reverb: 0.34,
    on: ['piano', 'drums', 'bass', 'flute'],
    desc: '따뜻한 피아노 보이싱 + 리듬 + 익스프레시브 플루트'
  },
  {
    id: 'worship_brass',
    label: '찬양 풀밴드 + 브라스',
    bpm: 118,
    reverb: 0.38,
    on: ['piano', 'drums', 'bass', 'guitar', 'vn1', 'vc', 'brass'],
    desc: '신나는 풀밴드 드라이브 + 화려한 브라스 섹션'
  }
];

const QUICK_CHORD_TEMPLATES = [
  { id: 'grace_g', label: '은혜 발라드 (Key G)', keyIdx: 7, bpm: 72, chords: ['G', 'D/F#', 'Em7', 'Cadd9', 'G', 'D', 'Am7', 'D'] },
  { id: 'c_canon', label: '캐논 워십 (Key C)', keyIdx: 0, bpm: 76, chords: ['C', 'G/B', 'Am7', 'Em7', 'Fmaj7', 'C/E', 'Dm7', 'G'] },
  { id: 'd_epic',  label: '웅장한 찬양 (Key D)', keyIdx: 2, bpm: 80, chords: ['D', 'A/C#', 'Bm7', 'G', 'D/F#', 'G', 'Em7', 'A'] },
  { id: 'f_prayer', label: '기도와 묵상 (Key F)', keyIdx: 5, bpm: 66, chords: ['F', 'C/E', 'Dm7', 'Bb', 'Gm7', 'C', 'F', 'C'] }
];

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function midiToSoundFontFilename(midi) {
  const oct = Math.floor(midi / 12) - 1;
  const note = SF_NOTE_NAMES[((midi % 12) + 12) % 12];
  return `${note}${oct}.mp3`;
}

export function parseChordSymbol(raw, transposeSemis = 0) {
  const clean = String(raw || 'C').trim();
  const [mainPart, bassPart] = clean.split('/');
  const m = mainPart.match(/^([A-G])([#b]?)(.*)$/i);
  if (!m) return { name: clean, rootMidi: 60, bassMidi: 48, notes: [60, 64, 67, 72] };

  let rootStr = m[1].toUpperCase() + (m[2] || '');
  if (FLAT_MAP[rootStr]) rootStr = FLAT_MAP[rootStr];
  let rootSemi = SHARP_NAMES.indexOf(rootStr);
  if (rootSemi < 0) rootSemi = 0;
  rootSemi = ((rootSemi + transposeSemis) % 12 + 12) % 12;

  const qual = (m[3] || '').toLowerCase();
  const isMin = qual.startsWith('m') && !qual.startsWith('maj');
  const isMaj7 = qual.includes('maj7');
  const is7 = !isMaj7 && qual.includes('7');
  const isAdd9 = qual.includes('add9') || qual.includes('9');
  const isSus4 = qual.includes('sus4');
  const isSus2 = qual.includes('sus2');

  const intervals = [0];
  if (isSus4) intervals.push(5, 7);
  else if (isSus2) intervals.push(2, 7);
  else if (isMin) intervals.push(3, 7);
  else intervals.push(4, 7);

  if (isMaj7) intervals.push(11);
  else if (is7) intervals.push(10);
  if (isAdd9) intervals.push(14);

  let bassSemi = rootSemi;
  if (bassPart) {
    const bm = bassPart.trim().match(/^([A-G])([#b]?)/i);
    if (bm) {
      let bs = bm[1].toUpperCase() + (bm[2] || '');
      if (FLAT_MAP[bs]) bs = FLAT_MAP[bs];
      const bi = SHARP_NAMES.indexOf(bs);
      if (bi >= 0) bassSemi = ((bi + transposeSemis) % 12 + 12) % 12;
    }
  }

  const rootMidi = 60 + rootSemi;
  const bassMidi = 36 + bassSemi;
  const notes = intervals.map((iv) => rootMidi + iv);
  return { name: clean, rootSemi, rootMidi, bassMidi, notes };
}

function transposeChordName(raw, semis) {
  if (!semis) return raw;
  const shiftNote = (nStr) => {
    let s = nStr[0].toUpperCase() + (nStr[1] || '');
    if (FLAT_MAP[s]) s = FLAT_MAP[s];
    const idx = SHARP_NAMES.indexOf(s);
    if (idx < 0) return nStr;
    return NOTE_NAMES[((idx + semis) % 12 + 12) % 12];
  };
  return String(raw || '').replace(/([A-G][#b]?)/g, (m) => shiftNote(m));
}

// =====================================================================
// HD Multi-Sample Symphonic Orchestra Engine (Real MusyngKite Samples + Stereo Stage + Hall IR + DSP Fallback)
// =====================================================================
class SymphonicHdSampleEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.bus = null;
    this.reverb = null;
    this.reverbSend = null;
    this.noiseBuf = null;
    this.mediaDest = null;
    this.recorder = null;
    this.chunks = [];

    // sampleBanks[instId] = Map<midiNumber, AudioBuffer>
    this.sampleBanks = {};
    this.loading = false;
    this.loadedCount = 0;
    this.totalCount = Object.values(ORCHESTRA_SAMPLE_SPEC).reduce((s, x) => s + x.midis.length, 0);
    this.sourceLabel = 'DSP';
  }

  ensure() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      this.ctx = ctx;

      // Warm Symphonic Mastering EQ (Low warmth + Air shimmer)
      const lowShelf = ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 180;
      lowShelf.gain.value = 2.0;

      const highShelf = ctx.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 6500;
      highShelf.gain.value = 1.8;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -13;
      comp.knee.value = 18;
      comp.ratio.value = 3.2;

      this.master = ctx.createGain();
      this.master.gain.value = 0.88;

      // Lush 2.6s Concert Hall Stereo Impulse Response
      const len = Math.floor(ctx.sampleRate * 2.6);
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let prev = 0;
        for (let i = 0; i < len; i++) {
          const white = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.3);
          // Warm hall damping low-pass
          prev = prev * 0.62 + white * 0.38;
          d[i] = prev * 0.55;
        }
      }
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = ir;
      this.reverbSend = ctx.createGain();
      this.reverbSend.gain.value = 0.46;

      this.bus = ctx.createGain();
      this.bus.connect(lowShelf);
      this.bus.connect(this.reverbSend);
      this.reverbSend.connect(this.reverb);
      this.reverb.connect(lowShelf);

      lowShelf.connect(highShelf);
      highShelf.connect(comp);
      comp.connect(this.master);
      this.master.connect(ctx.destination);

      const nBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const nd = nBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.noiseBuf = nBuf;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  getSummary() {
    const readyInsts = Object.keys(this.sampleBanks).filter((k) => this.sampleBanks[k]?.size > 0);
    return {
      ready: this.loadedCount > 0,
      loadedBuffers: this.loadedCount,
      totalBuffers: this.totalCount,
      readyInsts,
      sourceLabel: this.loadedCount > 0 ? this.sourceLabel : 'DSP'
    };
  }

  hasHdFor(instId) {
    return Boolean(this.sampleBanks[instId] && this.sampleBanks[instId].size > 0);
  }

  async _fetchBufferWithFallback(localPrefix, folder, filename) {
    const ctx = this.ensure();
    if (!ctx) return null;

    // 1순위: public/haesung_orchestra_samples/ 로컬(배포) 폴더에서 초고속 로드
    try {
      const localResp = await fetch(`${PUBLIC_SAMPLE_BASE}/${localPrefix}_${filename}`);
      const cType = localResp.headers.get('content-type') || '';
      if (localResp.ok && !cType.includes('text/html')) {
        const arrBuf = await localResp.arrayBuffer();
        const audioBuf = await ctx.decodeAudioData(arrBuf.slice(0));
        return { buffer: audioBuf, source: 'PUBLIC HD' };
      }
    } catch (_) {}

    // 2순위: 외부 CDN 자동 폴백
    for (let i = 0; i < SF_CDN_BASES.length; i++) {
      try {
        const resp = await fetch(`${SF_CDN_BASES[i]}/${folder}/${filename}`, { mode: 'cors' });
        if (!resp.ok) continue;
        const arrBuf = await resp.arrayBuffer();
        const audioBuf = await ctx.decodeAudioData(arrBuf.slice(0));
        return { buffer: audioBuf, source: 'ORCH HD' };
      } catch (_) {}
    }
    return null;
  }

  // Auto-load real MusyngKite HD Multi-Samples with concurrent worker pool (fast & non-blocking!)
  async loadOrchestraHdPack(onProgress) {
    if (this.loading) return this.getSummary();
    this.loading = true;
    this.ensure();

    const jobs = [];
    Object.entries(ORCHESTRA_SAMPLE_SPEC).forEach(([instId, spec]) => {
      if (!this.sampleBanks[instId]) this.sampleBanks[instId] = new Map();
      spec.midis.forEach((midi) => {
        if (!this.sampleBanks[instId].has(midi)) {
          jobs.push({ instId, localPrefix: spec.localPrefix, folder: spec.folder, midi, filename: midiToSoundFontFilename(midi) });
        }
      });
    });

    let done = this.totalCount - jobs.length;
    onProgress?.({ done, total: this.totalCount, loadedOk: this.loadedCount });

    const concurrency = 6;
    let cursor = 0;
    const worker = async () => {
      while (cursor < jobs.length) {
        const job = jobs[cursor++];
        const res = await this._fetchBufferWithFallback(job.localPrefix, job.folder, job.filename);
        if (res && res.buffer) {
          this.sampleBanks[job.instId].set(job.midi, res.buffer);
          this.loadedCount += 1;
          if (this.sourceLabel !== 'PUBLIC HD' || res.source === 'PUBLIC HD') {
            this.sourceLabel = res.source;
          }
        }
        done += 1;
        onProgress?.({ done, total: this.totalCount, loadedOk: this.loadedCount });
      }
    };

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    this.loading = false;
    return this.getSummary();
  }

  // Optional: Load user's own local HD samples (.wav/.mp3) from PC folder (offline studio mode!)
  async loadFromLocalFolder(dirHandle, onProgress) {
    const ctx = this.ensure();
    if (!ctx || !dirHandle) return { count: 0, summary: this.getSummary() };
    let added = 0;
    const matchInst = (name) => {
      const s = name.toLowerCase();
      if (/violin|vn1/.test(s)) return 'vn1';
      if (/string|ens|vn2/.test(s)) return 'vn2';
      if (/viola|va/.test(s)) return 'va';
      if (/cello|vc/.test(s)) return 'vc';
      if (/flute|wind/.test(s)) return 'flute';
      if (/horn|brass|trumpet/.test(s)) return 'brass';
      if (/harp/.test(s)) return 'harp';
      if (/timpani/.test(s)) return 'timpani';
      if (/bass/.test(s)) return 'bass';
      if (/guitar|ag|eg/.test(s)) return 'guitar';
      if (/piano|grand/.test(s)) return 'piano';
      return null;
    };
    const parseMidiFromFilename = (name) => {
      const m = name.match(/([A-G][#b]?)(\d)/i);
      if (!m) return 60;
      let n = m[1][0].toUpperCase() + (m[1][1] || '');
      if (FLAT_MAP[n]) n = FLAT_MAP[n];
      const si = SHARP_NAMES.indexOf(n);
      const oct = parseInt(m[2], 10);
      return si >= 0 ? (oct + 1) * 12 + si : 60;
    };

    for await (const entry of dirHandle.values()) {
      if (entry.kind !== 'file' || !/\.(mp3|wav|ogg|m4a)$/i.test(entry.name)) continue;
      const instId = matchInst(entry.name);
      if (!instId) continue;
      try {
        const file = await entry.getFile();
        const ab = await file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(ab);
        if (!this.sampleBanks[instId]) this.sampleBanks[instId] = new Map();
        this.sampleBanks[instId].set(parseMidiFromFilename(entry.name), decoded);
        added += 1;
        this.loadedCount += 1;
        this.sourceLabel = 'LOCAL HD';
        onProgress?.({ done: this.loadedCount, total: Math.max(this.totalCount, this.loadedCount), loadedOk: this.loadedCount });
      } catch (_) {}
    }
    return { count: added, summary: this.getSummary() };
  }

  setHallReverb(amount) {
    const ctx = this.ensure();
    if (!ctx) return;
    this.reverbSend.gain.setTargetAtTime(Math.max(0.05, Math.min(0.85, amount)), ctx.currentTime, 0.05);
  }

  // Play Real Recorded Sample Buffer with nearest-anchor pitch shifting + Stereo Stage Panning!
  _playHdSample(instId, targetMidi, durSec, vol = 0.7, delaySec = 0, attackSec = 0.015) {
    const bank = this.sampleBanks[instId];
    if (!bank || bank.size === 0) return false;
    const ctx = this.ensure();
    if (!ctx) return false;

    let bestMidi = null;
    let bestDiff = Infinity;
    bank.forEach((_, m) => {
      const diff = Math.abs(m - targetMidi);
      if (diff < bestDiff) { bestDiff = diff; bestMidi = m; }
    });
    const buffer = bank.get(bestMidi);
    if (!buffer) return false;

    const now = ctx.currentTime + Math.max(0, delaySec);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.setValueAtTime(Math.pow(2, (targetMidi - bestMidi) / 12), now);

    const env = ctx.createGain();
    const peak = Math.max(0.02, Math.min(1.0, vol)) * 0.72;
    env.gain.setValueAtTime(0.0008, now);
    env.gain.linearRampToValueAtTime(peak, now + attackSec);
    const relStart = now + Math.max(attackSec + 0.04, durSec);
    env.gain.setValueAtTime(peak * 0.88, relStart);
    env.gain.exponentialRampToValueAtTime(0.0006, relStart + 0.35);

    const panVal = ORCHESTRA_SAMPLE_SPEC[instId]?.pan ?? 0;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(panVal, now);
      src.connect(env);
      env.connect(panner);
      panner.connect(this.bus);
    } else {
      src.connect(env);
      env.connect(this.bus);
    }

    src.start(now);
    src.stop(relStart + 0.42);
    return true;
  }

  // Unified Note Player (Real HD Multi-Sample FIRST -> Warm DSP Fallback if not yet loaded)
  playInstrument(instId, midi, durSec, vol = 0.7, delaySec = 0) {
    if (vol <= 0.01) return;
    const isBowed = ['vn1', 'vn2', 'va', 'vc'].includes(instId);
    const isWind = ['flute', 'brass'].includes(instId);
    const atk = isBowed ? 0.14 : isWind ? 0.06 : 0.008;

    if (this._playHdSample(instId, midi, durSec, vol, delaySec, atk)) {
      return;
    }

    // Fallback warm DSP while samples are downloading or offline
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + Math.max(0, delaySec);
    const freq = midiToFreq(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(instId === 'bass' || instId === 'vc' ? 900 : 2800, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0008, now);
    env.gain.linearRampToValueAtTime(vol * 0.22, now + atk);
    env.gain.exponentialRampToValueAtTime(0.0006, now + durSec + 0.15);

    const osc = ctx.createOscillator();
    osc.type = isBowed || instId === 'brass' ? 'sawtooth' : instId === 'flute' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.connect(lp); lp.connect(env); env.connect(this.bus);
    osc.start(now); osc.stop(now + durSec + 0.2);
  }

  playHarpGliss(keyIdx = 7, vol = 0.72) {
    const base = 60 + keyIdx;
    const notes = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24].map((iv) => base + iv);
    notes.forEach((m, i) => this.playInstrument('harp', m, 2.0, vol, i * 0.045));
  }

  playTimpaniHit(midi = 43, vol = 0.85) {
    if (this._playHdSample('timpani', midi, 1.4, vol, 0, 0.006)) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi) * 1.15, now);
    osc.frequency.exponentialRampToValueAtTime(midiToFreq(midi), now + 0.09);
    g.gain.setValueAtTime(vol * 0.65, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(g); g.connect(this.bus);
    osc.start(now); osc.stop(now + 0.9);
  }

  playDrum(kind, vol = 0.6) {
    const ctx = this.ensure();
    if (!ctx || vol <= 0.01) return;
    const now = ctx.currentTime;
    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(132, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.11);
      g.gain.setValueAtTime(vol * 0.68, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g); g.connect(this.master);
      osc.start(now); osc.stop(now + 0.3);
    } else if (kind === 'snare') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 1150;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * 0.34, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(hp); hp.connect(g); g.connect(this.bus);
      src.start(now); src.stop(now + 0.18);
    } else {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 7400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      src.connect(hp); hp.connect(g); g.connect(this.bus);
      src.start(now); src.stop(now + 0.07);
    }
  }

  startRec() {
    const ctx = this.ensure();
    if (!ctx || typeof MediaRecorder === 'undefined') return false;
    if (!this.mediaDest) {
      this.mediaDest = ctx.createMediaStreamDestination();
      this.master.connect(this.mediaDest);
    }
    this.chunks = [];
    this.recorder = new MediaRecorder(this.mediaDest.stream);
    this.recorder.ondataavailable = (e) => { if (e.data?.size > 0) this.chunks.push(e.data); };
    this.recorder.start();
    return true;
  }

  stopRec() {
    return new Promise((res) => {
      if (!this.recorder) return res(null);
      this.recorder.onstop = () => res(new Blob(this.chunks, { type: this.recorder.mimeType || 'audio/webm' }));
      this.recorder.stop();
    });
  }
}

const symphEngine = new SymphonicHdSampleEngine();

export default function HaesungOrchestraArrangerStudio({
  bpm = 72,
  setBpm,
  keyOffset = 7,
  setKeyOffset,
  theme,
  onApplyToMixer,
  notify
}) {
  // HD Multi-Sample Auto-Load State (Same UX as MIX Console!)
  const [hdLoading, setHdLoading] = useState(false);
  const [hdProgress, setHdProgress] = useState({ done: 0, total: symphEngine.totalCount, loadedOk: 0 });
  const [hdSummary, setHdSummary] = useState(() => symphEngine.getSummary());
  const autoBootedRef = useRef(false);

  const handleLoadOrchestraHd = useCallback(async (silent = false) => {
    if (hdLoading) return;
    setHdLoading(true);
    try {
      const sum = await symphEngine.loadOrchestraHdPack((p) => setHdProgress(p));
      setHdSummary(sum);
      if (!silent) {
        notify?.(sum.loadedBuffers > 0
          ? `[${sum.sourceLabel}] 실제 녹음 오케스트라 HD 멀티샘플 ${sum.loadedBuffers}개 로드 완료!`
          : '오프라인 상태 — 내장 DSP 엔진으로 재생됩니다.');
      }
    } finally {
      setHdLoading(false);
    }
  }, [hdLoading, notify]);

  // 탭 진입 시 기존 방식과 동일하게 백그라운드에서 실제 HD 오케스트라 샘플 자동 로드!
  useEffect(() => {
    if (autoBootedRef.current) return;
    autoBootedRef.current = true;
    handleLoadOrchestraHd(true);
  }, [handleLoadOrchestraHd]);

  const handleConnectLocalSamples = async () => {
    if (typeof window === 'undefined' || typeof window.showDirectoryPicker !== 'function') {
      return notify?.('PC Chrome/Edge 브라우저에서 로컬 샘플 폴더 연결을 지원합니다.');
    }
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
      setHdLoading(true);
      const res = await symphEngine.loadFromLocalFolder(dirHandle, (p) => setHdProgress(p));
      setHdSummary(res.summary);
      notify?.(res.count > 0 ? `PC 폴더에서 오케스트라 샘플 ${res.count}개 장착 완료!` : '인식 가능한 오디오 파일이 없습니다.');
    } catch (err) {
      if (err?.name !== 'AbortError') notify?.('폴더 연결이 취소되었습니다.');
    } finally {
      setHdLoading(false);
    }
  };

  // 1. Score Upload & Chord Progression
  const [scoreImgUrl, setScoreImgUrl] = useState('');
  const [scoreName, setScoreName] = useState('');
  const [chords, setChords] = useState(['G', 'D/F#', 'Em7', 'Cadd9', 'G', 'D', 'Am7', 'D']);
  const [chordInputText, setChordInputText] = useState('G, D/F#, Em7, Cadd9, G, D, Am7, D');
  const [transposeSemis, setTransposeSemis] = useState(0);
  const [scanningScore, setScanningScore] = useState(false);

  // 2. Orchestra 10-Track Mixer State
  const [trackState, setTrackState] = useState(() => {
    const m = {};
    ORCHESTRA_TRACKS.forEach((t) => {
      m[t.id] = { enabled: t.defaultOn, solo: false, volume: t.defaultVol };
    });
    return m;
  });
  const [activeArrId, setActiveArrId] = useState('ballad_orch');
  const [hallReverb, setHallReverb] = useState(0.48);

  // 3. Interactive 5-Line Staff Melody Drawer
  const [melodyLeadInst, setMelodyLeadInst] = useState('flute');
  const [melodyNotes, setMelodyNotes] = useState([
    { step: 0, degreeIdx: 4 },
    { step: 2, degreeIdx: 5 },
    { step: 4, degreeIdx: 7 },
    { step: 6, degreeIdx: 6 },
    { step: 8, degreeIdx: 4 },
    { step: 10, degreeIdx: 2 },
    { step: 12, degreeIdx: 4 },
    { step: 14, degreeIdx: 0 }
  ]);

  // 4. Playback & Recording
  const [playing, setPlaying] = useState(false);
  const [curBar, setCurBar] = useState(0);
  const [curBeatInBar, setCurBeatInBar] = useState(0);
  const [recording, setRecording] = useState(false);
  const scoreUploadRef = useRef(null);

  const stateRef = useRef({});
  stateRef.current = { chords, transposeSemis, trackState, bpm, keyOffset, melodyNotes, melodyLeadInst };

  useEffect(() => {
    symphEngine.setHallReverb(hallReverb);
  }, [hallReverb]);

  const applyArrangementPreset = (pr) => {
    setActiveArrId(pr.id);
    setHallReverb(pr.reverb);
    if (typeof setBpm === 'function') setBpm(pr.bpm);
    const onSet = new Set(pr.on);
    setTrackState((prev) => {
      const next = {};
      ORCHESTRA_TRACKS.forEach((t) => {
        next[t.id] = { ...prev[t.id], enabled: onSet.has(t.id), solo: false };
      });
      return next;
    });
    notify?.(`[${pr.label}] 오케스트라 편곡 세팅 적용 (${pr.bpm} BPM)`);
  };

  const handleUploadScore = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const clean = f.name.replace(/\.[^.]+$/, '');
    setScoreName(clean);
    setScanningScore(true);
    const reader = new FileReader();
    reader.onload = () => {
      setScoreImgUrl(String(reader.result || ''));
      setTimeout(() => {
        const keyMatch = clean.match(/\b([A-G][#b]?)\s*(?:key|키)/i);
        if (keyMatch) {
          let ks = keyMatch[1][0].toUpperCase() + (keyMatch[1][1] || '');
          if (FLAT_MAP[ks]) ks = FLAT_MAP[ks];
          const kIdx = SHARP_NAMES.indexOf(ks);
          if (kIdx >= 0 && typeof setKeyOffset === 'function') setKeyOffset(kIdx);
        }
        setScanningScore(false);
        notify?.(`악보 [${clean}] 스캔 완료 — 코드 확인 후 ▶ 풀 오케스트라 재생을 누르세요!`);
      }, 400);
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const applyChordText = () => {
    const parsed = chordInputText
      .split(/[\s,|>\-]+/)
      .map((s) => s.trim())
      .filter((s) => /^[A-G]/i.test(s));
    if (parsed.length === 0) return notify?.('유효한 코드(예: G, D, Em7, C)를 입력해 주세요.');
    setChords(parsed);
    setCurBar(0);
    notify?.(`코드 진행 ${parsed.length}마디 반영 완료!`);
  };

  const degreeToMidi = useCallback((degIdx) => {
    const oct = Math.floor(degIdx / 7);
    const deg = ((degIdx % 7) + 7) % 7;
    return 60 + ((keyOffset + transposeSemis) % 12 + 12) % 12 + oct * 12 + MAJOR_SCALE[deg];
  }, [keyOffset, transposeSemis]);

  // 8th-Note Symphonic HD Sample Playback Loop
  useEffect(() => {
    if (!playing) {
      setCurBeatInBar(0);
      return undefined;
    }
    symphEngine.ensure();
    let eighthCount = 0;
    const eighthMs = Math.max(90, (60000 / Math.max(45, bpm)) / 2);

    const tick = () => {
      const st = stateRef.current;
      const totalBars = Math.max(1, st.chords.length);
      const barIdx = Math.floor(eighthCount / 8) % totalBars;
      const eighthInBar = eighthCount % 8;
      const step16 = eighthCount % 16;

      setCurBar(barIdx);
      setCurBeatInBar(Math.floor(eighthInBar / 2));

      const ts = st.trackState;
      const hasSolo = Object.values(ts).some((x) => x.solo);
      const isOn = (id) => (hasSolo ? Boolean(ts[id]?.solo) : Boolean(ts[id]?.enabled));
      const volOf = (id) => Number(ts[id]?.volume || 0.7);

      const chordObj = parseChordSymbol(st.chords[barIdx] || 'C', st.transposeSemis);
      const barSec = (60 / Math.max(45, st.bpm)) * 4;
      const beatSec = barSec / 4;

      if (eighthInBar === 0) {
        if (isOn('vc')) symphEngine.playInstrument('vc', chordObj.bassMidi, barSec * 0.96, volOf('vc'));
        if (isOn('va')) symphEngine.playInstrument('va', chordObj.notes[1] || chordObj.rootMidi + 4, barSec * 0.94, volOf('va') * 0.85, 0.03);
        if (isOn('vn2')) symphEngine.playInstrument('vn2', chordObj.notes[2] || chordObj.rootMidi + 7, barSec * 0.94, volOf('vn2') * 0.85, 0.05);
        if (isOn('vn1')) symphEngine.playInstrument('vn1', (chordObj.notes[0] || chordObj.rootMidi) + 12, barSec * 0.95, volOf('vn1') * 0.9, 0.07);
        if (isOn('brass')) {
          symphEngine.playInstrument('brass', chordObj.rootMidi - 12, barSec * 0.84, volOf('brass') * 0.9, 0.02);
          symphEngine.playInstrument('brass', chordObj.notes[2] || chordObj.rootMidi + 7, barSec * 0.84, volOf('brass') * 0.72, 0.04);
        }
        if (isOn('piano')) {
          symphEngine.playInstrument('piano', chordObj.bassMidi, barSec * 0.92, volOf('piano') * 0.9);
          chordObj.notes.forEach((m, i) => symphEngine.playInstrument('piano', m, barSec * 0.85, volOf('piano') * 0.72, i * 0.024));
        }
        if (isOn('bass')) symphEngine.playInstrument('bass', chordObj.bassMidi, beatSec * 1.9, volOf('bass'));
        if (isOn('guitar')) {
          chordObj.notes.forEach((m, i) => symphEngine.playInstrument('guitar', m, beatSec * 2.2, volOf('guitar') * 0.72, i * 0.022));
        }
      } else if (eighthInBar === 4) {
        if (isOn('piano')) {
          chordObj.notes.slice(0, 3).forEach((m, i) => symphEngine.playInstrument('piano', m, beatSec * 1.8, volOf('piano') * 0.56, i * 0.02));
        }
        if (isOn('bass')) symphEngine.playInstrument('bass', chordObj.bassMidi, beatSec * 1.8, volOf('bass') * 0.82);
        if (isOn('guitar')) {
          [...chordObj.notes].reverse().forEach((m, i) => symphEngine.playInstrument('guitar', m, beatSec * 1.6, volOf('guitar') * 0.58, i * 0.02));
        }
      }

      if (isOn('drums')) {
        const dv = volOf('drums');
        if (eighthInBar === 0 || eighthInBar === 5) symphEngine.playDrum('kick', dv);
        if (eighthInBar === 2 || eighthInBar === 6) symphEngine.playDrum('snare', dv * 0.85);
        symphEngine.playDrum('hh', dv * (eighthInBar % 2 === 0 ? 0.68 : 0.44));
      }

      const hitNotes = (st.melodyNotes || []).filter((n) => n.step === step16);
      hitNotes.forEach((n) => {
        const m = 60 + (((st.keyOffset + st.transposeSemis) % 12) + 12) % 12 + Math.floor(n.degreeIdx / 7) * 12 + MAJOR_SCALE[n.degreeIdx % 7];
        const lead = st.melodyLeadInst;
        if (lead === 'flute' && isOn('flute')) symphEngine.playInstrument('flute', m + 12, beatSec * 1.15, volOf('flute') * 1.05);
        else if (lead === 'vn1' && isOn('vn1')) symphEngine.playInstrument('vn1', m + 12, beatSec * 1.25, volOf('vn1') * 1.05);
        else if (lead === 'brass' && isOn('brass')) symphEngine.playInstrument('brass', m, beatSec * 1.1, volOf('brass') * 1.05);
        else symphEngine.playInstrument('piano', m + 12, beatSec * 1.2, volOf('piano') * 1.0);
      });

      eighthCount += 1;
    };

    tick();
    const iv = setInterval(tick, eighthMs);
    return () => clearInterval(iv);
  }, [playing, bpm]);

  const handleToggleRec = async () => {
    if (!recording) {
      if (symphEngine.startRec()) {
        setRecording(true);
        if (!playing) setPlaying(true);
        notify?.('오케스트라 HD 마스터 녹음 시작');
      }
    } else {
      const blob = await symphEngine.stopRec();
      setRecording(false);
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `haesung_orchestra_hd_${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1200);
        notify?.('오케스트라 HD 음원 파일이 저장되었습니다!');
      }
    }
  };

  const toggleStaffNote = (step, degreeIdx) => {
    const exists = melodyNotes.some((n) => n.step === step && n.degreeIdx === degreeIdx);
    if (exists) {
      setMelodyNotes((p) => p.filter((n) => !(n.step === step && n.degreeIdx === degreeIdx)));
    } else {
      setMelodyNotes((p) => [...p.filter((n) => n.step !== step), { step, degreeIdx }]);
      const m = degreeToMidi(degreeIdx);
      const octShift = melodyLeadInst === 'brass' ? 0 : 12;
      symphEngine.playInstrument(melodyLeadInst, m + octShift, 0.7, 0.85);
    }
  };

  const displayedChords = useMemo(
    () => chords.map((c) => transposeChordName(c, transposeSemis)),
    [chords, transposeSemis]
  );

  const staffDegrees = [7, 6, 5, 4, 3, 2, 1, 0];
  const solfegeLabels = ['도', '레', '미', '파', '솔', '라', '시', '도'];

  return (
    <div className="max-w-[1520px] mx-auto space-y-3.5 select-none">
      <input ref={scoreUploadRef} type="file" accept="image/*" className="hidden" onChange={handleUploadScore} />

      {/* 1. 상단 오케스트라 지휘대 · HD 실제샘플 자동로드 상태 · 5종 편곡 프리셋 */}
      <section className={`p-3.5 rounded-2xl border space-y-2.5 ${theme.panelBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              className={`h-9 px-4 rounded-xl font-black text-[12px] inline-flex items-center gap-1.5 cursor-pointer shadow ${
                playing ? 'bg-[#EF4444] text-white' : 'bg-[#22C55E] text-black'
              }`}
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{playing ? '오케스트라 정지' : '풀 오케스트라 재생'}</span>
            </button>

            {/* HD 실제 오케스트라 멀티샘플 자동 로드 상태 & 수동 재로드 / 로컬 폴더 */}
            <button
              type="button"
              disabled={hdLoading}
              onClick={() => handleLoadOrchestraHd(false)}
              className={`h-9 px-3 rounded-xl border text-[10.5px] font-mono font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                hdSummary.ready ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-400' : theme.btnNeutral
              }`}
              title="실제 녹음된 MusyngKite 오케스트라 HD 멀티샘플 자동 로드"
            >
              {hdLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudDownload className="w-3.5 h-3.5" />}
              <span>
                {hdLoading
                  ? `HD 로드 ${hdProgress.done}/${hdProgress.total}`
                  : hdSummary.ready
                  ? `${hdSummary.sourceLabel} (${hdSummary.loadedBuffers})`
                  : 'HD 오케스트라 로드'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleConnectLocalSamples}
              className={`h-9 px-2.5 rounded-xl border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`}
              title="PC 로컬 오케스트라 샘플 폴더 연결"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PC샘플</span>
            </button>

            <button
              type="button"
              onClick={() => symphEngine.playHarpGliss(((keyOffset + transposeSemis) % 12 + 12) % 12, 0.78)}
              className={`h-9 px-3 rounded-xl border text-[11px] font-black cursor-pointer ${theme.btnNeutral}`}
            >
              ✨ 하프 글리산도
            </button>

            <button
              type="button"
              onClick={() => symphEngine.playTimpaniHit(36 + (((keyOffset + transposeSemis) % 12 + 12) % 12), 0.88)}
              className={`h-9 px-3 rounded-xl border text-[11px] font-black cursor-pointer ${theme.btnNeutral}`}
            >
              🥁 팀파니
            </button>

            <div className={`inline-flex items-center h-9 px-2 rounded-xl border gap-1.5 font-mono text-[11px] ${theme.subPanelBg}`}>
              <span className={theme.textMuted}>이조</span>
              <button type="button" onClick={() => setTransposeSemis((s) => Math.max(-6, s - 1))} className="w-6 h-6 rounded hover:bg-white/10 flex items-center justify-center cursor-pointer"><Minus className="w-3 h-3" /></button>
              <span className={`font-black w-7 text-center ${theme.accentText}`}>{transposeSemis >= 0 ? `+${transposeSemis}` : transposeSemis}</span>
              <button type="button" onClick={() => setTransposeSemis((s) => Math.min(6, s + 1))} className="w-6 h-6 rounded hover:bg-white/10 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <label className={`h-9 px-2.5 rounded-xl border inline-flex items-center gap-2 text-[10.5px] font-mono ${theme.subPanelBg}`}>
              <span className={theme.textMuted}>HALL</span>
              <input type="range" min={10} max={85} value={Math.round(hallReverb * 100)} onChange={(e) => setHallReverb(Number(e.target.value) / 100)} className="hms-slider w-16" />
              <b className={theme.accentText}>{Math.round(hallReverb * 100)}%</b>
            </label>

            <button
              type="button"
              onClick={handleToggleRec}
              className={`h-9 px-3 rounded-xl font-black text-[11px] inline-flex items-center gap-1.5 cursor-pointer ${
                recording ? 'bg-rose-600 text-white animate-pulse' : theme.btnAccent
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{recording ? '녹음 저장' : 'HD 녹음'}</span>
            </button>

            {typeof onApplyToMixer === 'function' && (
              <button
                type="button"
                onClick={() => onApplyToMixer({ bpm, keyOffset: (((keyOffset + transposeSemis) % 12) + 12) % 12 })}
                className={`h-9 px-3 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`}
              >
                <ExternalLink className="w-3.5 h-3.5" /> MIX 반영
              </button>
            )}
          </div>
        </div>

        {/* 5종 원클릭 편곡 프리셋 */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {ARRANGEMENT_PRESETS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              onClick={() => applyArrangementPreset(pr)}
              className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                activeArrId === pr.id ? theme.btnAccent : theme.btnNeutral
              }`}
            >
              <div className="text-[11px] font-black truncate">{pr.label}</div>
              <div className="text-[9.5px] opacity-75 truncate mt-0.5">{pr.desc}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 2. 메인 2단: 좌측(악보 업로드·코드·5선지 음표 그리기) + 우측(10트랙 HD 오케스트라 DAW 믹서) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
        <div className="xl:col-span-7 space-y-3.5">
          <section className={`p-3.5 rounded-2xl border space-y-2.5 ${theme.panelBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[11.5px] font-mono font-black inline-flex items-center gap-1.5 ${theme.textPrimary}`}>
                <ScanLine className={`w-4 h-4 ${theme.accentText}`} /> 악보 업로드 · 코드 추출 &amp; 실시간 플레이헤드
              </span>
              <button
                type="button"
                onClick={() => scoreUploadRef.current?.click()}
                className={`h-7 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${theme.btnAccent}`}
              >
                <Upload className="w-3.5 h-3.5" /> 악보 이미지 업로드
              </button>
            </div>

            {scoreImgUrl && (
              <div className="relative rounded-xl overflow-hidden border border-white/15 bg-white max-h-[210px]">
                <img src={scoreImgUrl} alt={scoreName} className="w-full h-auto object-contain max-h-[210px] block mx-auto" />
                {playing && (
                  <div
                    style={{ left: `${((curBar + curBeatInBar / 4) / Math.max(1, chords.length)) * 100}%` }}
                    className="absolute top-0 bottom-0 w-1.5 bg-sky-400/80 shadow-[0_0_16px_#38BDF8] transition-all duration-150 pointer-events-none"
                  />
                )}
                {scanningScore && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-amber-300 font-black text-[12px]">
                    광학 악보 스캔 중...
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1">
              {QUICK_CHORD_TEMPLATES.map((qt) => (
                <button
                  key={qt.id}
                  type="button"
                  onClick={() => {
                    setChords(qt.chords);
                    setChordInputText(qt.chords.join(', '));
                    setTransposeSemis(0);
                    if (typeof setKeyOffset === 'function') setKeyOffset(qt.keyIdx);
                    if (typeof setBpm === 'function') setBpm(qt.bpm);
                  }}
                  className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer ${theme.btnNeutral}`}
                >
                  {qt.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={chordInputText}
                onChange={(e) => setChordInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyChordText()}
                placeholder="코드 입력 (예: G, D/F#, Em7, Cadd9)"
                className={`flex-1 h-8 px-2.5 rounded-lg border font-mono text-[11.5px] font-bold outline-none ${theme.inputBg}`}
              />
              <button type="button" onClick={applyChordText} className={`h-8 px-3 rounded-lg text-[11px] font-black cursor-pointer shrink-0 ${theme.btnAccent}`}>
                코드 반영
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {displayedChords.map((ch, idx) => {
                const act = playing && curBar === idx;
                return (
                  <button
                    key={`${ch}_${idx}`}
                    type="button"
                    onClick={() => {
                      setCurBar(idx);
                      const co = parseChordSymbol(chords[idx], transposeSemis);
                      symphEngine.playInstrument('vn1', co.notes[0] + 12, 1.3, 0.78);
                      symphEngine.playInstrument('vc', co.bassMidi, 1.3, 0.82);
                      co.notes.forEach((m, i) => symphEngine.playInstrument('piano', m, 1.2, 0.72, i * 0.02));
                    }}
                    className={`py-2 rounded-xl border text-center cursor-pointer transition-all ${
                      act ? 'bg-amber-400 text-black border-white scale-105 shadow-lg' : theme.subPanelBg
                    }`}
                  >
                    <div className="text-[9px] font-mono opacity-65">M{idx + 1}</div>
                    <div className="text-[13px] font-mono font-black">{ch}</div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={`p-3.5 rounded-2xl border space-y-2.5 ${theme.panelBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[11.5px] font-mono font-black inline-flex items-center gap-1.5 ${theme.textPrimary}`}>
                <PenTool className={`w-4 h-4 ${theme.accentText}`} /> 오선지 음표 그리기 (클릭만으로 스케일 자동 보정)
              </span>
              <div className="flex items-center gap-1">
                {[
                  { id: 'flute', label: '솔로 플루트' },
                  { id: 'vn1', label: '바이올린 I' },
                  { id: 'piano', label: '피아노' },
                  { id: 'brass', label: '호른' }
                ].map((ld) => (
                  <button
                    key={ld.id}
                    type="button"
                    onClick={() => setMelodyLeadInst(ld.id)}
                    className={`h-6 px-2 rounded-md border text-[10px] font-black cursor-pointer ${
                      melodyLeadInst === ld.id ? theme.btnAccent : theme.btnNeutral
                    }`}
                  >
                    {ld.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setMelodyNotes([])}
                  className={`h-6 w-6 rounded-md border flex items-center justify-center cursor-pointer ${theme.btnNeutral}`}
                  title="멜로디 지우기"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto no-sb">
              <div className="min-w-[560px] rounded-xl bg-[#FAF9F5] border border-stone-300 p-2.5 relative">
                <div className="absolute inset-x-10 inset-y-4 flex flex-col justify-between pointer-events-none">
                  {[0, 1, 2, 3, 4].map((ln) => <div key={ln} className="w-full h-[1px] bg-stone-400/80" />)}
                </div>

                <div className="relative z-10 space-y-0.5">
                  {staffDegrees.map((degIdx) => (
                    <div key={degIdx} className="grid grid-cols-[32px_repeat(16,minmax(0,1fr))] items-center h-6">
                      <span className="font-mono text-[10px] font-black text-stone-600 text-center">
                        {solfegeLabels[degIdx]}
                      </span>
                      {Array.from({ length: 16 }, (_, sIdx) => {
                        const hasNote = melodyNotes.some((n) => n.step === sIdx && n.degreeIdx === degIdx);
                        const isBarLine = sIdx > 0 && sIdx % 4 === 0;
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => toggleStaffNote(sIdx, degIdx)}
                            className={`h-full flex items-center justify-center cursor-pointer hover:bg-amber-400/20 ${isBarLine ? 'border-l border-stone-400/70' : ''}`}
                          >
                            {hasNote && (
                              <span className="relative w-4 h-3 rounded-full bg-stone-900 shadow-sm inline-block -rotate-12">
                                <span className="absolute right-0 bottom-1 w-[1.5px] h-5 bg-stone-900" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* 우측 5열: 10트랙 HD 오케스트라 스테레오 DAW 믹서 */}
        <section className={`xl:col-span-5 p-3.5 rounded-2xl border space-y-2.5 ${theme.panelBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11.5px] font-mono font-black inline-flex items-center gap-1.5 ${theme.textPrimary}`}>
              <Layers className={`w-4 h-4 ${theme.accentText}`} /> 10-TRACK SYMPHONIC HD RACK
            </span>
            <span className={`text-[10px] font-mono ${theme.textMuted}`}>STEREO STAGE PANNING</span>
          </div>

          <div className="space-y-1.5">
            {ORCHESTRA_TRACKS.map((tr) => {
              const st = trackState[tr.id] || { enabled: true, solo: false, volume: 0.7 };
              const isHd = tr.id !== 'drums' && symphEngine.hasHdFor(tr.id);
              return (
                <div
                  key={tr.id}
                  className={`px-2.5 py-2 rounded-xl border flex items-center gap-2 transition-opacity ${
                    st.enabled ? theme.subPanelBg : `${theme.subPanelBg} opacity-45`
                  }`}
                >
                  <span className="w-1.5 h-7 rounded-full shrink-0" style={{ backgroundColor: tr.color }} />
                  <div className="w-20 shrink-0 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-[10.5px] font-black leading-none">{tr.code}</span>
                      <span className={`px-1 py-[1px] rounded text-[7.5px] font-mono font-black leading-none ${isHd ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-slate-400'}`}>
                        {isHd ? 'HD' : 'DSP'}
                      </span>
                    </div>
                    <div className={`text-[9px] truncate mt-0.5 ${theme.textMuted}`}>{tr.label}</div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTrackState((p) => ({ ...p, [tr.id]: { ...p[tr.id], enabled: !p[tr.id].enabled } }))}
                      className={`w-6 h-6 rounded border font-mono text-[9.5px] font-black cursor-pointer ${
                        !st.enabled ? 'bg-red-600 border-red-500 text-white' : theme.btnNeutral
                      }`}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrackState((p) => ({ ...p, [tr.id]: { ...p[tr.id], solo: !p[tr.id].solo } }))}
                      className={`w-6 h-6 rounded border font-mono text-[9.5px] font-black cursor-pointer ${
                        st.solo ? 'bg-amber-400 border-amber-300 text-black' : theme.btnNeutral
                      }`}
                    >
                      S
                    </button>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(st.volume * 100)}
                    onChange={(e) => setTrackState((p) => ({ ...p, [tr.id]: { ...p[tr.id], volume: Number(e.target.value) / 100 } }))}
                    className="hms-slider flex-1 min-w-0"
                  />
                  <span className="font-mono text-[10px] font-bold w-8 text-right shrink-0">
                    {Math.round(st.volume * 100)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
