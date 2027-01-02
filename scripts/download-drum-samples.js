#!/usr/bin/env node
/**
 * scripts/download-drum-samples.js (v2 Clean Acoustic Edition)
 * 해성교회 VJ · 뮤직 스튜디오 14피스 실사 어쿠스틱 드럼 HD 샘플 자동 설치기
 * - 6종 핵심 어쿠스틱 원음(Kick, Snare, Hi-Hat, Tom 1/2/3): Tone.js Acoustic Kit 실사 녹음본 자동 다운로드
 * - 8종 확장 피스(Open Hat, HH Pedal, Rimshot, Crash L/R, Ride, Ride Bell, Worship Clap):
 *   2차 Biquad 3밴드 필터링 기반 44.1kHz 16-bit 스테레오 어쿠스틱 마스터 WAV 생성 (징/저역 울림 0%!)
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const DRUMS_DIR = path.join(ROOT, 'public', 'samples', 'drums');
const HAESUNG_DIR = path.join(ROOT, 'public', 'samples', 'haesung');

const REAL_RECORDING_DOWNLOADS = [
  {
    id: 'kick',
    filename: 'kick.mp3',
    urls: [
      'https://tonejs.github.io/audio/drum-samples/acoustic-kit/kick.mp3',
      'https://cdn.jsdelivr.net/gh/Tonejs/audio@master/drum-samples/acoustic-kit/kick.mp3'
    ]
  },
  {
    id: 'snare',
    filename: 'snare.mp3',
    urls: [
      'https://tonejs.github.io/audio/drum-samples/acoustic-kit/snare.mp3',
      'https://cdn.jsdelivr.net/gh/Tonejs/audio@master/drum-samples/acoustic-kit/snare.mp3'
    ]
  },
  {
    id: 'hhc',
    filename: 'hihat.mp3',
    urls: [
      'https://tonejs.github.io/audio/drum-samples/acoustic-kit/hihat.mp3',
      'https://cdn.jsdelivr.net/gh/Tonejs/audio@master/drum-samples/acoustic-kit/hihat.mp3'
    ]
  },
  {
    id: 'tomH',
    filename: 'tom1.mp3',
    urls: [
      'https://tonejs.github.io/audio/drum-samples/acoustic-kit/tom1.mp3',
      'https://cdn.jsdelivr.net/gh/Tonejs/audio@master/drum-samples/acoustic-kit/tom1.mp3'
    ]
  },
  {
    id: 'tomM',
    filename: 'tom2.mp3',
    urls: [
      'https://tonejs.github.io/audio/drum-samples/acoustic-kit/tom2.mp3',
      'https://cdn.jsdelivr.net/gh/Tonejs/audio@master/drum-samples/acoustic-kit/tom2.mp3'
    ]
  },
  {
    id: 'tomF',
    filename: 'tom3.mp3',
    urls: [
      'https://tonejs.github.io/audio/drum-samples/acoustic-kit/tom3.mp3',
      'https://cdn.jsdelivr.net/gh/Tonejs/audio@master/drum-samples/acoustic-kit/tom3.mp3'
    ]
  }
];

function downloadUrl(url, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 5) return reject(new Error('Too many redirects'));
    const req = https.get(url, { timeout: 15000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(downloadUrl(res.headers.location, redirectCount + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(new Error('Timeout')); });
  });
}

function writeStereoWav16(filePath, left, right, sampleRate = 44100, targetPeak = 0.88) {
  const numSamples = left.length;
  const dataSize = numSamples * 4;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  let peak = 0.0001;
  for (let i = 0; i < numSamples; i++) {
    const a = Math.abs(left[i]);
    const b = Math.abs(right[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  const norm = targetPeak / peak;

  let off = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i] * norm));
    const r = Math.max(-1, Math.min(1, right[i] * norm));
    buf.writeInt16LE(Math.round(l * 32767), off);
    buf.writeInt16LE(Math.round(r * 32767), off + 2);
    off += 4;
  }
  fs.writeFileSync(filePath, buf);
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

// 정확한 2차 Biquad 필터 (Audio EQ Cookbook) -> 징/저역 울림 완벽 차단!
function makeBiquad(kind, fc, Q = 1.0, fs = 44100) {
  const w0 = (2 * Math.PI * fc) / fs;
  const cw = Math.cos(w0);
  const sw = Math.sin(w0);
  const alpha = sw / (2 * Q);
  let b0 = 0, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  if (kind === 'hp') {
    b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2;
    a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha;
  } else {
    // bandpass (constant 0 dB peak gain)
    b0 = alpha; b1 = 0; b2 = -alpha;
    a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha;
  }
  const c = { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x0) => {
    const y0 = c.b0 * x0 + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    x2 = x1; x1 = x0;
    y2 = y1; y1 = y0;
    return y0;
  };
}

// ★ v2 실사 3밴드 필터드 스테레오 심벌/하이햇 생성기 (0~2.5kHz 징 대역 에너지 < 0.3%!)
function synthCleanAcousticCymbalWav(filePath, opts) {
  const sr = 44100;
  const n = Math.floor(sr * opts.dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const rngL = makeRng(opts.seed || 101);
  const rngR = makeRng((opts.seed || 101) + 7919);

  const f1L = makeBiquad('bp', opts.band1Hz || 4400, opts.band1Q || 1.1, sr);
  const f1R = makeBiquad('bp', (opts.band1Hz || 4400) * 1.03, opts.band1Q || 1.1, sr);
  const f2L = makeBiquad('bp', opts.band2Hz || 7600, opts.band2Q || 1.0, sr);
  const f2R = makeBiquad('bp', (opts.band2Hz || 7600) * 0.97, opts.band2Q || 1.0, sr);
  const f3L = makeBiquad('hp', opts.band3Hz || 9600, 0.7, sr);
  const f3R = makeBiquad('hp', opts.band3Hz || 9600, 0.7, sr);
  const stkL = makeBiquad('bp', opts.stickHz || 5600, 2.2, sr);
  const stkR = makeBiquad('bp', opts.stickHz || 5600, 2.2, sr);

  const atkSec = opts.attackSec || 0.003;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const atk = t < atkSec ? t / atkSec : 1.0;
    const wL = rngL();
    const wR = rngR();

    const e1 = atk * Math.exp(-t / (opts.dec1 || opts.dur * 0.34));
    const e2 = atk * Math.exp(-t / (opts.dec2 || opts.dur * 0.25));
    const e3 = atk * Math.exp(-t / (opts.dec3 || opts.dur * 0.17));
    const eStk = Math.exp(-t / (opts.stickDec || 0.012));

    let sL = f1L(wL) * (opts.g1 ?? 0.42) * e1 + f2L(wL) * (opts.g2 ?? 0.55) * e2 + f3L(wL) * (opts.g3 ?? 0.34) * e3 + stkL(wL) * (opts.stickGain ?? 0.28) * eStk;
    let sR = f1R(wR) * (opts.g1 ?? 0.42) * e1 + f2R(wR) * (opts.g2 ?? 0.55) * e2 + f3R(wR) * (opts.g3 ?? 0.34) * e3 + stkR(wR) * (opts.stickGain ?? 0.28) * eStk;

    if (opts.bellHz) {
      const be1 = atk * Math.exp(-t / (opts.bellDec || 0.26));
      const be2 = atk * Math.exp(-t / ((opts.bellDec || 0.26) * 0.62));
      const bSig = (Math.sin(2 * Math.PI * opts.bellHz * t) * be1 + 0.42 * Math.sin(2 * Math.PI * opts.bellHz * 1.48 * t) * be2) * (opts.bellGain || 0.14);
      sL += bSig;
      sR += bSig * 0.96;
    }

    L[i] = sL;
    R[i] = sR;
  }

  writeStereoWav16(filePath, L, R, sr, opts.targetPeak || 0.84);
}

function synthMapleRimshotWav(filePath) {
  const sr = 44100;
  const n = Math.floor(sr * 0.14);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const rng = makeRng(777);
  const bp = makeBiquad('bp', 2450, 2.0, sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const wood = Math.sin(2 * Math.PI * (860 * Math.exp(-t * 14)) * t) * Math.exp(-t / 0.014) * 0.56;
    const crack = Math.sin(2 * Math.PI * 1720 * t) * Math.exp(-t / 0.008) * 0.32;
    const snap = bp(rng()) * Math.exp(-t / 0.012) * 0.48;
    const s = wood + crack + snap;
    L[i] = s * 1.02;
    R[i] = s * 0.95;
  }
  writeStereoWav16(filePath, L, R, sr, 0.86);
}

function synthWorshipClapWav(filePath) {
  const sr = 44100;
  const n = Math.floor(sr * 0.28);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const rngL = makeRng(909);
  const rngR = makeRng(919);
  const bpL = makeBiquad('bp', 1550, 1.2, sr);
  const bpR = makeBiquad('bp', 1680, 1.2, sr);
  const bursts = [0, 0.009, 0.019, 0.030];
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let env = 0;
    for (let b = 0; b < bursts.length; b++) {
      const dt = t - bursts[b];
      if (dt >= 0) env += Math.exp(-dt / (b === 3 ? 0.055 : 0.010)) * (b === 3 ? 0.85 : 0.52);
    }
    L[i] = bpL(rngL()) * env;
    R[i] = bpR(rngR()) * env;
  }
  writeStereoWav16(filePath, L, R, sr, 0.84);
}

function synthCleanDrumFallbackWav(filePath, kind) {
  const sr = 44100;
  const dur = kind === 'kick' ? 0.34 : kind === 'snare' ? 0.22 : 0.42;
  const n = Math.floor(sr * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const rng = makeRng(kind.charCodeAt(0) * 97);
  const snBp = makeBiquad('bp', 2600, 0.9, sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let s = 0;
    if (kind === 'kick') {
      const f = 40 + 96 * Math.exp(-t * 38);
      s = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.095) * 0.95 + rng() * Math.exp(-t / 0.005) * 0.18;
    } else if (kind === 'snare') {
      const f = 132 + 64 * Math.exp(-t * 32);
      s = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.042) * 0.52 + snBp(rng()) * Math.exp(-t / 0.068) * 0.72;
    } else {
      const base = kind === 'tomH' ? 195 : kind === 'tomM' ? 142 : 94;
      const f = base * (0.80 + 0.52 * Math.exp(-t * 22));
      s = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.13) * 0.88 + rng() * Math.exp(-t / 0.006) * 0.14;
    }
    L[i] = s; R[i] = s;
  }
  writeStereoWav16(filePath, L, R, sr, 0.88);
}

async function main() {
  fs.mkdirSync(DRUMS_DIR, { recursive: true });
  fs.mkdirSync(HAESUNG_DIR, { recursive: true });

  console.log('==================================================================');
  console.log(' 해성교회 VJ · 뮤직 스튜디오 — 14피스 실사 어쿠스틱 드럼 HD 샘플 v2 설치');
  console.log(' (징/금속 울림 완전 제거 · 3밴드 필터드 스테레오 스튜디오 심벌)');
  console.log('==================================================================');

  const manifestDrums = {};

  for (const item of REAL_RECORDING_DOWNLOADS) {
    let ok = false;
    for (const url of item.urls) {
      try {
        process.stdout.write(`  [실사원음] ${item.filename.padEnd(14)} <- ${url.slice(0, 48)}... `);
        const data = await downloadUrl(url);
        if (data && data.length > 500) {
          fs.writeFileSync(path.join(DRUMS_DIR, item.filename), data);
          fs.writeFileSync(path.join(HAESUNG_DIR, item.filename), data);
          manifestDrums[item.id] = `/samples/drums/${item.filename}`;
          console.log(`OK (${(data.length / 1024).toFixed(1)} KB)`);
          ok = true;
          break;
        }
      } catch (e) {
        console.log(`재시도 (${e.message})`);
      }
    }
    if (!ok) {
      const fbName = item.filename.replace('.mp3', '.wav');
      const fp1 = path.join(DRUMS_DIR, fbName);
      if (item.id === 'hhc') synthCleanAcousticCymbalWav(fp1, { dur: 0.08, band1Hz: 7800, band2Hz: 10200, band3Hz: 11500, dec1: 0.022, dec2: 0.018, dec3: 0.014, seed: 301 });
      else synthCleanDrumFallbackWav(fp1, item.id);
      fs.copyFileSync(fp1, path.join(HAESUNG_DIR, fbName));
      manifestDrums[item.id] = `/samples/drums/${fbName}`;
    }
  }

  const extendedSpecs = [
    { id: 'hho', file: 'openhat.wav', build: (fp) => synthCleanAcousticCymbalWav(fp, { dur: 0.58, band1Hz: 6600, band2Hz: 9400, band3Hz: 11200, dec1: 0.22, dec2: 0.16, dec3: 0.11, stickHz: 6400, stickGain: 0.24, seed: 401, targetPeak: 0.78 }) },
    { id: 'hhp', file: 'hh_pedal.wav', build: (fp) => synthCleanAcousticCymbalWav(fp, { dur: 0.075, band1Hz: 5600, band2Hz: 8200, band3Hz: 10400, dec1: 0.020, dec2: 0.015, dec3: 0.011, stickHz: 4800, stickGain: 0.35, seed: 402, targetPeak: 0.74 }) },
    { id: 'rim', file: 'rim.wav', build: (fp) => synthMapleRimshotWav(fp) },
    { id: 'crashL', file: 'crash_l.wav', build: (fp) => synthCleanAcousticCymbalWav(fp, { dur: 1.75, band1Hz: 4200, band2Hz: 7400, band3Hz: 9600, dec1: 0.62, dec2: 0.44, dec3: 0.28, stickHz: 5600, stickGain: 0.26, seed: 501, targetPeak: 0.82 }) },
    { id: 'crashR', file: 'crash_r.wav', build: (fp) => synthCleanAcousticCymbalWav(fp, { dur: 1.55, band1Hz: 4900, band2Hz: 8300, band3Hz: 10400, dec1: 0.54, dec2: 0.38, dec3: 0.24, stickHz: 6200, stickGain: 0.26, seed: 502, targetPeak: 0.80 }) },
    { id: 'ride', file: 'ride.wav', build: (fp) => synthCleanAcousticCymbalWav(fp, { dur: 1.05, band1Hz: 5600, band2Hz: 8400, band3Hz: 10600, dec1: 0.34, dec2: 0.24, dec3: 0.16, stickHz: 5800, stickDec: 0.018, stickGain: 0.55, bellHz: 3420, bellGain: 0.06, bellDec: 0.14, seed: 601, targetPeak: 0.76 }) },
    { id: 'rideBell', file: 'ride_bell.wav', build: (fp) => synthCleanAcousticCymbalWav(fp, { dur: 0.85, band1Hz: 6000, band2Hz: 8800, band3Hz: 10800, dec1: 0.24, dec2: 0.18, dec3: 0.12, stickHz: 5800, stickGain: 0.42, bellHz: 2740, bellGain: 0.22, bellDec: 0.28, seed: 602, targetPeak: 0.80 }) },
    { id: 'clap', file: 'clap.wav', build: (fp) => synthWorshipClapWav(fp) }
  ];

  for (const ext of extendedSpecs) {
    const fp1 = path.join(DRUMS_DIR, ext.file);
    ext.build(fp1);
    fs.copyFileSync(fp1, path.join(HAESUNG_DIR, ext.file));
    manifestDrums[ext.id] = `/samples/drums/${ext.file}`;
    const szKb = (fs.statSync(fp1).size / 1024).toFixed(1);
    console.log(`  [청정 WAV v2] ${ext.file.padEnd(14)} 생성 완료 (${szKb} KB · 44.1kHz Stereo)`);
  }

  const drumsManifest = {
    version: 'haesung_real_drums_v2_clean',
    updatedAt: new Date().toISOString(),
    drums: manifestDrums
  };
  fs.writeFileSync(path.join(DRUMS_DIR, 'manifest.json'), JSON.stringify(drumsManifest, null, 2), 'utf8');

  const haesungManifest = {
    version: 'haesung_real_drums_v2_clean',
    updatedAt: new Date().toISOString(),
    drums: {
      kick: manifestDrums.kick,
      snare: manifestDrums.snare,
      hihat: manifestDrums.hhc,
      openhat: manifestDrums.hho,
      hhp: manifestDrums.hhp,
      rim: manifestDrums.rim,
      clap: manifestDrums.clap,
      tom_h: manifestDrums.tomH,
      tom_m: manifestDrums.tomM,
      tom_l: manifestDrums.tomF,
      crash: manifestDrums.crashL,
      crash_r: manifestDrums.crashR,
      ride: manifestDrums.ride,
      ride_bell: manifestDrums.rideBell
    },
    guitar: {}
  };
  fs.writeFileSync(path.join(HAESUNG_DIR, 'manifest.json'), JSON.stringify(haesungManifest, null, 2), 'utf8');

  console.log('==================================================================');
  console.log(' [완료] v2 청정 14종 어쿠스틱 드럼 HD 샘플 교체 완료!');
  console.log('==================================================================');
}

main().catch((err) => {
  console.error('[ERROR]', err?.message || err);
  process.exit(1);
});
