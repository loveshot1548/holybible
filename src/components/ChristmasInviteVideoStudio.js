import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Play,
  Pause,
  Download,
  Copy,
  Smartphone,
  Film,
  Sparkles,
  Upload,
  Music,
  MapPin,
  Clock,
  Calendar,
  ExternalLink,
  Check,
  RotateCcw,
  Volume2,
  VolumeX,
  Sliders,
  Layers,
  Monitor,
  ShieldCheck
} from 'lucide-react';

const TOTAL_SEC = 15;

const RESOLUTIONS = {
  hd: { w: 720, h: 1280, label: '720p HD (빠른 렌더링)', bps: 4_800_000 },
  fhd: { w: 1080, h: 1920, label: '1080p Full HD (방송국급)', bps: 8_500_000 }
};

const COLOR_LUTS = {
  candlelight: {
    id: 'candlelight',
    label: '캔들라이트 (따뜻한 성탄)',
    tint: 'rgba(255, 194, 112, 0.16)',
    vignetteTop: 'rgba(18, 11, 8, 0.56)',
    vignetteBot: 'rgba(14, 8, 5, 0.84)',
    accent: '#F5D08A',
    primary: '#9E1B24',
    secondary: '#1B4332',
    beam: 'rgba(255, 224, 158, 0.14)'
  },
  velvetGala: {
    id: 'velvetGala',
    label: '벨벳 갈라 (딥 버건디)',
    tint: 'rgba(190, 48, 68, 0.14)',
    vignetteTop: 'rgba(24, 6, 10, 0.62)',
    vignetteBot: 'rgba(16, 4, 7, 0.88)',
    accent: '#FCE2AE',
    primary: '#7F1D1D',
    secondary: '#2B1418',
    beam: 'rgba(253, 218, 155, 0.15)'
  },
  nordicSnow: {
    id: 'nordicSnow',
    label: '노르딕 스노우 (실버 블루)',
    tint: 'rgba(150, 200, 255, 0.14)',
    vignetteTop: 'rgba(9, 17, 29, 0.58)',
    vignetteBot: 'rgba(6, 12, 22, 0.86)',
    accent: '#E0F2FE',
    primary: '#1E3A5F',
    secondary: '#0F172A',
    beam: 'rgba(205, 232, 255, 0.16)'
  },
  kodakEditorial: {
    id: 'kodakEditorial',
    label: '코닥 포트라 400 (필름 화보)',
    tint: 'rgba(235, 205, 168, 0.15)',
    vignetteTop: 'rgba(22, 18, 15, 0.48)',
    vignetteBot: 'rgba(18, 14, 11, 0.80)',
    accent: '#F3D8A8',
    primary: '#8C3B2B',
    secondary: '#263829',
    beam: 'rgba(255, 240, 210, 0.12)'
  }
};

const BUILTIN_TRACKS = [
  { id: 'silentNight', label: '고요한 밤 (첼레스타 + 성전 패드)' },
  { id: 'joyToTheWorld', label: '기쁘다 구주 오셨네 (차임벨 + 스트링)' },
  { id: 'cathedralPad', label: '성탄 성전 앰비언트 (따뜻한 하프 패드)' },
  { id: 'none', label: '내장 음악 끄기 (무음 / 직접 업로드)' }
];

// =====================================================================
// 방송국급 프로시저럴 Web Audio 성탄 캐롤 & 시네마 패드 신시사이저
// =====================================================================
const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0
};

const CAROL_SEQUENCES = {
  silentNight: [
    // [timeSec, note, durSec, padNotes]
    [0.0, 'G4', 1.05, ['C3', 'G3', 'E4']],
    [1.05, 'A4', 0.35, null],
    [1.4, 'G4', 0.7, null],
    [2.1, 'E4', 1.8, ['C3', 'G3', 'C4']],
    [4.0, 'G4', 1.05, ['C3', 'G3', 'E4']],
    [5.05, 'A4', 0.35, null],
    [5.4, 'G4', 0.7, null],
    [6.1, 'E4', 1.8, ['C3', 'G3', 'C4']],
    [8.0, 'D5', 1.2, ['G3', 'B3', 'F4']],
    [9.2, 'D5', 0.65, null],
    [9.85, 'B4', 1.7, ['G3', 'D4', 'G4']],
    [11.6, 'C5', 1.2, ['C3', 'E3', 'G3']],
    [12.8, 'C5', 0.65, null],
    [13.45, 'G4', 1.5, ['C3', 'G3', 'E4']]
  ],
  joyToTheWorld: [
    [0.0, 'C5', 0.7, ['C3', 'G3', 'E4']],
    [0.75, 'B4', 0.5, null],
    [1.25, 'A4', 0.35, null],
    [1.65, 'G4', 1.0, ['C3', 'G3', 'C4']],
    [2.7, 'F4', 0.45, ['F3', 'A3', 'C4']],
    [3.2, 'E4', 0.65, ['C3', 'G3', 'E4']],
    [3.9, 'D4', 0.65, ['G3', 'B3', 'D4']],
    [4.6, 'C4', 1.4, ['C3', 'G3', 'E4']],
    [6.3, 'G4', 0.5, ['G3', 'B3', 'D4']],
    [6.85, 'A4', 1.1, ['F3', 'A3', 'C4']],
    [8.0, 'A4', 0.45, null],
    [8.5, 'B4', 1.1, ['G3', 'B3', 'D4']],
    [9.65, 'B4', 0.45, null],
    [10.15, 'C5', 1.6, ['C3', 'G3', 'E4']],
    [12.0, 'E5', 0.7, ['C3', 'G3', 'C4']],
    [12.8, 'D5', 0.7, ['G3', 'B3', 'D4']],
    [13.6, 'C5', 1.4, ['C3', 'G3', 'E4']]
  ],
  cathedralPad: [
    [0.0, 'E4', 1.6, ['C3', 'G3', 'D4']],
    [1.6, 'G4', 1.6, null],
    [3.2, 'B4', 1.8, ['A3', 'E4', 'G4']],
    [5.0, 'A4', 1.6, ['F3', 'C4', 'A4']],
    [6.8, 'G4', 1.8, ['C3', 'G3', 'E4']],
    [8.8, 'D4', 1.6, ['G3', 'D4', 'B4']],
    [10.6, 'E4', 1.8, ['F3', 'C4', 'A4']],
    [12.6, 'C5', 2.2, ['C3', 'G3', 'E4']]
  ]
};

function scheduleProceduralCarol(ctx, destNode, trackId, startOffsetSec = 0) {
  const seq = CAROL_SEQUENCES[trackId];
  if (!seq || !ctx || !destNode) return () => {};

  const master = ctx.createGain();
  master.gain.value = 0.28;

  // 스테레오 홀 리버브 유사 피드백 딜레이 네트워크
  const delayL = ctx.createDelay(1.0);
  const delayR = ctx.createDelay(1.0);
  delayL.delayTime.value = 0.24;
  delayR.delayTime.value = 0.31;
  const fbL = ctx.createGain();
  const fbR = ctx.createGain();
  fbL.gain.value = 0.34;
  fbR.gain.value = 0.32;
  const wet = ctx.createGain();
  wet.gain.value = 0.36;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2600;

  master.connect(destNode);
  master.connect(filter);
  filter.connect(delayL);
  filter.connect(delayR);
  delayL.connect(fbL);
  fbL.connect(delayR);
  delayR.connect(fbR);
  fbR.connect(delayL);
  delayL.connect(wet);
  delayR.connect(wet);
  wet.connect(destNode);

  const nodes = [];
  const baseNow = ctx.currentTime + 0.05;

  seq.forEach(([t, note, dur, padNotes]) => {
    const startAt = baseNow + t - startOffsetSec;
    if (startAt + dur < baseNow) return;
    const playAt = Math.max(baseNow, startAt);

    // 1) 첼레스타 / 뮤직박스 멜로디 (기본음 + 2배음 + 4배음 벨 어택)
    const freq = NOTE_FREQ[note] || 440;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, playAt);
    osc2.frequency.setValueAtTime(freq * 2, playAt);

    const harmGain = ctx.createGain();
    harmGain.gain.value = trackId === 'joyToTheWorld' ? 0.24 : 0.14;

    gain.gain.setValueAtTime(0.0001, playAt);
    gain.gain.exponentialRampToValueAtTime(0.45, playAt + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, playAt + Math.max(0.4, dur * 1.45));

    osc1.connect(gain);
    osc2.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(master);

    osc1.start(playAt);
    osc2.start(playAt);
    osc1.stop(playAt + Math.max(0.5, dur * 1.6));
    osc2.stop(playAt + Math.max(0.5, dur * 1.6));
    nodes.push(osc1, osc2);

    // 2) 따뜻한 성전 아날로그 패드 화음
    if (Array.isArray(padNotes)) {
      padNotes.forEach((pn) => {
        const pf = NOTE_FREQ[pn];
        if (!pf) return;
        const po = ctx.createOscillator();
        const pg = ctx.createGain();
        po.type = 'sine';
        po.frequency.setValueAtTime(pf, playAt);
        pg.gain.setValueAtTime(0.0001, playAt);
        pg.gain.linearRampToValueAtTime(0.11, playAt + 0.45);
        pg.gain.exponentialRampToValueAtTime(0.0008, playAt + 2.5);
        po.connect(pg);
        pg.connect(master);
        po.start(playAt);
        po.stop(playAt + 2.6);
        nodes.push(po);
      });
    }
  });

  return () => {
    nodes.forEach((n) => {
      try { n.stop(); } catch (_) {}
    });
    try { master.disconnect(); } catch (_) {}
  };
}

// =====================================================================
// Canvas 모션 그래픽 헬퍼
// =====================================================================
function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapKoreanLines(ctx, text, maxWidth) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const words = raw.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function easeOutCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuart(t) {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
}

function buildDepthParticles(count = 84) {
  return Array.from({ length: count }, (_, idx) => {
    const layer = idx % 3; // 0: 원경, 1: 중경, 2: 근경 보케
    return {
      x: ((idx * 137.508) % 100) / 100,
      y: ((idx * 73.13) % 100) / 100,
      r: layer === 0 ? 1.4 + (idx % 3) * 0.6 : layer === 1 ? 2.6 + (idx % 4) * 0.9 : 5.5 + (idx % 5) * 1.8,
      speed: layer === 0 ? 0.022 : layer === 1 ? 0.042 : 0.068,
      drift: ((idx % 9) - 4) * 0.007,
      alpha: layer === 0 ? 0.28 : layer === 1 ? 0.58 : 0.24,
      warm: idx % 3 === 0,
      layer
    };
  });
}

function createFilmGrainCanvas() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const gctx = c.getContext('2d');
  if (!gctx) return null;
  const img = gctx.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 11;
  }
  gctx.putImageData(img, 0, 0);
  return c;
}

export default function ChristmasInviteVideoStudio({
  open,
  onClose,
  data = {},
  logoSrc = '',
  coverSrc = '',
  onToast
}) {
  const [mode, setMode] = useState('video'); // 'video' | 'invite'
  const [resolutionKey, setResolutionKey] = useState('fhd'); // 'hd' | 'fhd'
  const [lutKey, setLutKey] = useState('candlelight');
  const [builtinTrack, setBuiltinTrack] = useState('silentNight');
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [cinematicBars, setCinematicBars] = useState(true);
  const [previewAudioOn, setPreviewAudioOn] = useState(false);

  const [customCover, setCustomCover] = useState(coverSrc || '/jubo/christmas_cover.png');
  const [bgmFile, setBgmFile] = useState(null);
  const [bgmName, setBgmName] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');

  const [form, setForm] = useState({
    introHook: '올겨울, 가장 따뜻한 초대',
    eventTitle: '해성교회 유치부 성탄 감사 예배',
    eventSub: data.sermonTitle || '아기 예수님의 탄생을 함께 기뻐해요',
    verse: data.sermonVerse || '누가복음 2장 14절',
    dateText: `${String(data.dateStr || '2026. 12. 20.').replace(/\.$/, '')} (주일)`,
    timeText: '오전 10시 50분',
    placeText: '해성교회 2층 유치부실',
    addressText: '서울특별시 중랑구 공릉로 50-1',
    phoneText: '02-948-2017',
    highlights: '성탄 발표 · 축복 말씀 · 달란트 & 성탄 선물',
    closingText: '우리 아이와 함께 꼭 오세요'
  });

  const canvasRef = useRef(null);
  const coverImgRef = useRef(null);
  const logoImgRef = useRef(null);
  const grainRef = useRef(null);
  const snowRef = useRef(buildDepthParticles(84));
  const rafRef = useRef(null);
  const playStartRef = useRef(0);
  const recorderRef = useRef(null);
  const previewAudioCtxRef = useRef(null);
  const stopSynthRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentSec, setCurrentSec] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const [copiedKey, setCopiedKey] = useState('');

  const [rsvpName, setRsvpName] = useState('');
  const [rsvpCount, setRsvpCount] = useState('2명 (부모+아이)');
  const [rsvpDone, setRsvpDone] = useState(false);

  const res = RESOLUTIONS[resolutionKey] || RESOLUTIONS.fhd;
  const lut = COLOR_LUTS[lutKey] || COLOR_LUTS.candlelight;

  const notify = useCallback(
    (msg) => {
      if (typeof onToast === 'function') onToast(msg);
    },
    [onToast]
  );

  useEffect(() => {
    grainRef.current = createFilmGrainCanvas();
  }, []);

  useEffect(() => {
    if (!open) return;
    if (coverSrc) setCustomCover(coverSrc);
    setForm((prev) => ({
      ...prev,
      eventSub: data.sermonTitle || prev.eventSub,
      verse: data.sermonVerse || prev.verse,
      dateText: data.dateStr
        ? `${String(data.dateStr).replace(/\.$/, '')} (주일)`
        : prev.dateText
    }));
  }, [open, coverSrc, data.sermonTitle, data.sermonVerse, data.dateStr]);

  useEffect(() => {
    if (!customCover) {
      coverImgRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { coverImgRef.current = img; };
    img.onerror = () => { coverImgRef.current = null; };
    img.src = customCover;
  }, [customCover]);

  useEffect(() => {
    if (!logoSrc) {
      logoImgRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { logoImgRef.current = img; };
    img.onerror = () => { logoImgRef.current = null; };
    img.src = logoSrc;
  }, [logoSrc]);

  // 미리보기 내장 성탄 오디오 제어
  const stopPreviewAudio = useCallback(() => {
    if (stopSynthRef.current) {
      stopSynthRef.current();
      stopSynthRef.current = null;
    }
    if (previewAudioCtxRef.current) {
      previewAudioCtxRef.current.close().catch(() => {});
      previewAudioCtxRef.current = null;
    }
    setPreviewAudioOn(false);
  }, []);

  const togglePreviewAudio = () => {
    if (previewAudioOn) {
      stopPreviewAudio();
      return;
    }
    if (builtinTrack === 'none' && !bgmFile) {
      notify('내장 캐롤 트랙을 선택하거나 BGM 파일을 올려주세요.');
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      previewAudioCtxRef.current = ctx;
      if (builtinTrack !== 'none' && !bgmFile) {
        stopSynthRef.current = scheduleProceduralCarol(ctx, ctx.destination, builtinTrack, currentSec);
      }
      setPreviewAudioOn(true);
    } catch (_) {
      notify('브라우저 오디오 재생을 시작할 수 없습니다.');
    }
  };

  useEffect(() => {
    if (!open) stopPreviewAudio();
    return () => stopPreviewAudio();
  }, [open, stopPreviewAudio]);

  // 방송국급 9:16 모션 그래픽스 프레임 렌더러 (720p / 1080p 비율 완벽 스케일링)
  const drawFrame = useCallback(
    (sec, hideGuides = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = res.w;
      const H = res.h;
      const S = W / 720; // 1080p일 때 1.5x 정밀 벡터 스케일
      const t = Math.max(0, Math.min(TOTAL_SEC, sec));
      const progress = t / TOTAL_SEC;

      ctx.save();
      ctx.clearRect(0, 0, W, H);
      ctx.scale(S, S);

      const VW = 720;
      const VH = 1280;

      // 1. 시네마틱 켄번즈 줌 + 미세 패닝 배경
      const img = coverImgRef.current;
      if (img && img.naturalWidth > 0) {
        const zoom = 1.02 + easeInOutQuart(progress) * 0.13;
        const panX = Math.sin(progress * Math.PI) * 14;
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const canvasRatio = VW / VH;
        let dw = VW * zoom;
        let dh = VH * zoom;
        if (imgRatio > canvasRatio) {
          dh = VH * zoom;
          dw = dh * imgRatio;
        } else {
          dw = VW * zoom;
          dh = dw / imgRatio;
        }
        ctx.drawImage(img, (VW - dw) / 2 + panX, (VH - dh) / 2, dw, dh);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, VH);
        bg.addColorStop(0, lut.secondary);
        bg.addColorStop(0.55, lut.primary);
        bg.addColorStop(1, '#0C0908');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, VW, VH);
      }

      // 2. 방송국급 컬러 그레이딩 LUT 틴트 + 아나모픽 볼류메트릭 빛줄기(God-Ray)
      ctx.fillStyle = lut.tint;
      ctx.fillRect(0, 0, VW, VH);

      const sweepX = VW * (0.2 + 0.6 * Math.sin(t * 0.35));
      const beam = ctx.createLinearGradient(sweepX - 180, 0, sweepX + 260, VH * 0.85);
      beam.addColorStop(0, 'rgba(255,255,255,0)');
      beam.addColorStop(0.45, lut.beam);
      beam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, VW, VH);

      // 따뜻한 호흡 광원 + 시네마 비네팅
      const warmPulse = 0.16 + Math.sin(t * 3.4) * 0.04;
      const glow = ctx.createRadialGradient(VW * 0.5, VH * 0.68, 24, VW * 0.5, VH * 0.68, 560);
      glow.addColorStop(0, `rgba(255, 206, 132, ${warmPulse})`);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, VW, VH);

      const overlay = ctx.createLinearGradient(0, 0, 0, VH);
      overlay.addColorStop(0, lut.vignetteTop);
      overlay.addColorStop(0.32, 'rgba(12, 8, 6, 0.16)');
      overlay.addColorStop(0.68, 'rgba(12, 8, 6, 0.24)');
      overlay.addColorStop(1, lut.vignetteBot);
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, VW, VH);

      // 3. 3단 심도 눈송이 & 샴페인 골드 보케 파티클
      snowRef.current.forEach((p, idx) => {
        const py = ((p.y + t * p.speed) % 1.08) * VH - 32;
        const px = ((p.x + Math.sin(t * 1.2 + idx) * 0.024 + t * p.drift + 1) % 1) * VW;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 4.4 + idx * 1.6);
        if (p.layer === 2) {
          const g = ctx.createRadialGradient(px, py, 0, px, py, p.r * 2.2);
          g.addColorStop(0, p.warm ? `rgba(255, 232, 168, ${p.alpha * twinkle})` : `rgba(255, 255, 255, ${p.alpha * twinkle})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, p.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.warm
            ? `rgba(255, 226, 158, ${p.alpha * twinkle})`
            : `rgba(255, 253, 248, ${p.alpha * twinkle})`;
          ctx.fill();
        }
      });

      // 4. 필름 그레인 질감 (오프스크린 패턴)
      if (grainRef.current) {
        const pat = ctx.createPattern(grainRef.current, 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, VW, VH);
        }
      }

      // 5. 상하단 시네마 레터박스 + 골드 헤어라인 프레임
      if (cinematicBars) {
        ctx.fillStyle = 'rgba(8, 7, 7, 0.88)';
        ctx.fillRect(0, 0, VW, 52);
        ctx.fillRect(0, VH - 52, VW, 52);
      }

      ctx.save();
      ctx.strokeStyle = 'rgba(240, 212, 158, 0.48)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 26, cinematicBars ? 68 : 26, VW - 52, VH - (cinematicBars ? 136 : 52), 24);
      ctx.stroke();

      // 상단 방송국 타이틀 바
      const topY = cinematicBars ? 104 : 68;
      ctx.fillStyle = 'rgba(255, 251, 244, 0.92)';
      drawRoundedRect(ctx, VW / 2 - 156, topY - 20, 312, 40, 20);
      ctx.fill();
      ctx.fillStyle = lut.primary;
      ctx.font = '800 18px "MaruBuri", "Pretendard", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MERRY CHRISTMAS · HAESUNG', VW / 2, topY + 1);
      ctx.restore();

      // 6. Scene 1 (0 ~ 3.8초): 키네틱 마스크 리빌 오프닝 훅
      if (t < 3.9) {
        const fadeIn = easeOutCubic(t / 0.85);
        const fadeOut = t > 3.05 ? 1 - easeOutCubic((t - 3.05) / 0.85) : 1;
        const alpha = fadeIn * fadeOut;
        const rise = (1 - fadeIn) * 34;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';

        // 골드 가로 디바이더 확장
        const lineW = 140 * fadeIn;
        ctx.strokeStyle = lut.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(VW / 2 - lineW, 246);
        ctx.lineTo(VW / 2 + lineW, 246);
        ctx.stroke();

        ctx.fillStyle = lut.accent;
        ctx.font = '700 22px "Cinzel", "MaruBuri", serif';
        ctx.fillText('SPECIAL CHRISTMAS INVITATION', VW / 2, 224 + rise * 0.4);

        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 22;
        ctx.font = '900 48px "MaruBuri", "Pretendard", sans-serif';
        ctx.fillText(form.introHook, VW / 2, 316 + rise);
        ctx.restore();
      }

      // 7. Scene 2 (3.4 ~ 8.4초): 프로스트 글래스 메인 타이틀 + 말씀 카드
      if (t >= 3.4 && t < 8.4) {
        const fadeIn = easeOutCubic((t - 3.4) / 0.85);
        const fadeOut = t > 7.5 ? 1 - easeOutCubic((t - 7.5) / 0.9) : 1;
        const alpha = fadeIn * fadeOut;
        const rise = (1 - fadeIn) * 36;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(16, 12, 10, 0.64)';
        drawRoundedRect(ctx, 54, 405 + rise, VW - 108, 330, 28);
        ctx.fill();
        ctx.strokeStyle = 'rgba(242, 212, 155, 0.68)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = lut.accent;
        ctx.font = '800 22px "MaruBuri", sans-serif';
        ctx.fillText(`—  ${form.verse}  —`, VW / 2, 462 + rise);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 42px "MaruBuri", "Pretendard", sans-serif';
        const titleLines = wrapKoreanLines(ctx, form.eventTitle, VW - 168);
        titleLines.slice(0, 2).forEach((ln, idx) => {
          ctx.fillText(ln, VW / 2, 536 + idx * 54 + rise);
        });

        ctx.fillStyle = '#FDEBD0';
        ctx.font = '600 25px "MaruBuri", sans-serif';
        const subLines = wrapKoreanLines(ctx, form.eventSub, VW - 168);
        subLines.slice(0, 2).forEach((ln, idx) => {
          ctx.fillText(ln, VW / 2, 650 + idx * 36 + rise);
        });
        ctx.restore();
      }

      // 8. Scene 3 (8.0 ~ 12.6초): 방송국 로워서드 스타일 예배 안내 카드
      if (t >= 8.0 && t < 12.6) {
        const fadeIn = easeOutCubic((t - 8.0) / 0.75);
        const fadeOut = t > 11.75 ? 1 - easeOutCubic((t - 11.75) / 0.85) : 1;
        const alpha = fadeIn * fadeOut;
        const rise = (1 - fadeIn) * 42;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(255, 251, 245, 0.95)';
        drawRoundedRect(ctx, 52, 600 + rise, VW - 104, 435, 28);
        ctx.fill();
        ctx.strokeStyle = '#C9A25B';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = lut.primary;
        drawRoundedRect(ctx, VW / 2 - 130, 574 + rise, 260, 48, 24);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 22px "MaruBuri", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('예배 · 잔치 안내', VW / 2, 599 + rise);

        const rows = [
          { label: '일 시', val: `${form.dateText} ${form.timeText}` },
          { label: '장 소', val: form.placeText },
          { label: '주 소', val: form.addressText },
          { label: '순 서', val: form.highlights }
        ];

        ctx.textAlign = 'left';
        rows.forEach((r, idx) => {
          const y = 678 + idx * 82 + rise;
          ctx.fillStyle = lut.secondary;
          ctx.font = '900 21px "MaruBuri", sans-serif';
          ctx.fillText(r.label, 92, y);

          ctx.fillStyle = '#1C1917';
          ctx.font = '700 23px "MaruBuri", "Pretendard", sans-serif';
          ctx.fillText(r.val, 200, y);

          if (idx < rows.length - 1) {
            ctx.strokeStyle = 'rgba(180, 155, 120, 0.34)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(92, y + 38);
            ctx.lineTo(VW - 92, y + 38);
            ctx.stroke();
          }
        });
        ctx.restore();
      }

      // 9. Scene 4 (12.2 ~ 15.0초): 공식 CI 로고 + 엔딩 초대 카드
      if (t >= 12.2) {
        const fadeIn = easeOutCubic((t - 12.2) / 0.85);
        const rise = (1 - fadeIn) * 26;
        ctx.save();
        ctx.globalAlpha = fadeIn;

        ctx.fillStyle = 'rgba(255, 251, 244, 0.95)';
        drawRoundedRect(ctx, 62, 435 + rise, VW - 124, 380, 30);
        ctx.fill();
        ctx.strokeStyle = '#C9A25B';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        const logo = logoImgRef.current;
        if (logo && logo.naturalWidth > 0) {
          const lw = 340;
          const lh = (logo.naturalHeight / logo.naturalWidth) * lw;
          ctx.drawImage(logo, VW / 2 - lw / 2, 488 + rise, lw, Math.min(lh, 130));
        } else {
          ctx.textAlign = 'center';
          ctx.fillStyle = lut.secondary;
          ctx.font = '900 34px "MaruBuri", serif';
          ctx.fillText('대한예수교장로회 해성교회', VW / 2, 550 + rise);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = lut.primary;
        ctx.font = '900 34px "MaruBuri", sans-serif';
        ctx.fillText(form.closingText, VW / 2, 680 + rise);

        ctx.fillStyle = '#4B3C33';
        ctx.font = '700 22px "MaruBuri", sans-serif';
        ctx.fillText(`${form.placeText} · 문의 ${form.phoneText}`, VW / 2, 744 + rise);
        ctx.restore();
      }

      // 10. 하단 오디오 리액티브 미니 스펙트럼 + 프로그레스 라인
      const barBaseY = VH - (cinematicBars ? 82 : 52);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(56, barBaseY, VW - 112, 3.5);
      ctx.fillStyle = lut.accent;
      ctx.fillRect(56, barBaseY, (VW - 112) * progress, 3.5);

      // 미세 오디오 파형 펄스 (음악이 있을 때)
      if (builtinTrack !== 'none' || bgmFile) {
        const waveCount = 18;
        for (let i = 0; i < waveCount; i++) {
          const h = 4 + Math.abs(Math.sin(t * 6.5 + i * 0.7)) * 12;
          ctx.fillStyle = 'rgba(253, 232, 176, 0.55)';
          ctx.fillRect(VW / 2 - (waveCount * 6) / 2 + i * 6, barBaseY - 10 - h, 3, h);
        }
      }

      // 11. 방송국/유튜브 쇼츠 세이프존 가이드 (미리보기 전용, 녹화 시 자동 숨김)
      if (showSafeZone && !hideGuides) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(44, 150, VW - 156, VH - 420);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.fillRect(VW - 112, VH - 540, 112, 340);
        ctx.fillRect(0, VH - 270, VW, 270);
        ctx.fillStyle = '#7DD3FC';
        ctx.font = '700 16px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('SHORTS / REELS SAFE ZONE', 54, 174);
        ctx.restore();
      }

      ctx.restore();
    },
    [form, res.w, res.h, lut, cinematicBars, showSafeZone, builtinTrack, bgmFile]
  );

  // 실시간 미리보기 루프
  useEffect(() => {
    if (!open || mode !== 'video' || isRecording) return undefined;
    if (!isPlaying) {
      drawFrame(currentSec, false);
      return undefined;
    }

    playStartRef.current = performance.now() - currentSec * 1000;
    const tick = (now) => {
      const elapsed = ((now - playStartRef.current) / 1000) % TOTAL_SEC;
      setCurrentSec(elapsed);
      drawFrame(elapsed, false);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [open, mode, isPlaying, isRecording, drawFrame]);

  // 15초 방송국급 쇼츠 영상 녹화 & 다운로드 (내장 캐롤 신스 또는 업로드 MP3 자동 합본)
  const handleRecordVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isRecording) return;

    stopPreviewAudio();

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    const mimeType = mimeCandidates.find((m) => window.MediaRecorder?.isTypeSupported(m)) || 'video/webm';

    setIsRecording(true);
    setIsPlaying(false);
    setRecordPct(0);

    let audioCtx = null;
    let audioEl = null;
    let stopSynth = null;

    try {
      const videoStream = canvas.captureStream(30);
      let combinedStream = videoStream;

      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && (bgmFile || builtinTrack !== 'none')) {
        audioCtx = new AC();
        const dest = audioCtx.createMediaStreamDestination();

        if (bgmFile) {
          audioEl = new Audio(URL.createObjectURL(bgmFile));
          audioEl.crossOrigin = 'anonymous';
          const srcNode = audioCtx.createMediaElementSource(audioEl);
          srcNode.connect(dest);
          srcNode.connect(audioCtx.destination);
          await audioEl.play().catch(() => {});
        } else if (builtinTrack !== 'none') {
          stopSynth = scheduleProceduralCarol(audioCtx, dest, builtinTrack, 0);
        }

        combinedStream = new MediaStream([
          ...videoStream.getVideoTracks(),
          ...dest.stream.getAudioTracks()
        ]);
      }

      const chunks = [];
      const rec = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: res.bps
      });
      recorderRef.current = rec;

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise((resolve) => {
        rec.onstop = () => resolve();
      });

      rec.start();
      const startMs = performance.now();

      await new Promise((resolve) => {
        const step = (now) => {
          const sec = (now - startMs) / 1000;
          if (sec >= TOTAL_SEC) {
            drawFrame(TOTAL_SEC, true);
            setCurrentSec(TOTAL_SEC);
            setRecordPct(100);
            resolve();
            return;
          }
          drawFrame(sec, true);
          setCurrentSec(sec);
          setRecordPct(Math.round((sec / TOTAL_SEC) * 100));
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      rec.stop();
      await donePromise;

      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `해성유치부_성탄초청영상_${resolutionKey}_${new Date().toISOString().slice(0, 10)}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify(`${res.w}×${res.h} 15초 성탄 초청 영상(.${ext}) 마스터링 완료`);
    } catch (_) {
      notify('영상 녹화 중 오류가 발생했습니다. Chrome 최신 버전에서 다시 시도해 주세요.');
    } finally {
      if (stopSynth) stopSynth();
      if (audioEl) {
        audioEl.pause();
        URL.revokeObjectURL(audioEl.src);
      }
      if (audioCtx) audioCtx.close().catch(() => {});
      setIsRecording(false);
      setIsPlaying(true);
    }
  };

  // 이모지 0% 클린 카카오톡 발송 문구
  const buildKakaoInviteText = () =>
    [
      `[해성교회 유치부 성탄 감사 예배 초대]`,
      ``,
      `${form.introHook}`,
      `"${form.eventSub}" (${form.verse})`,
      ``,
      `- 일시: ${form.dateText} ${form.timeText}`,
      `- 장소: ${form.placeText} (${form.addressText})`,
      `- 순서: ${form.highlights}`,
      youtubeUrl ? `- 초대 영상: ${youtubeUrl}` : '',
      data.songQrUrl ? `- 주제 찬양: ${data.songQrUrl}` : '',
      `- 오시는 길: https://map.naver.com/p/search/${encodeURIComponent(form.addressText)}`,
      ``,
      `${form.closingText} (문의: ${form.phoneText})`
    ]
      .filter(Boolean)
      .join('\n');

  const handleCopyKakao = async () => {
    try {
      await navigator.clipboard.writeText(buildKakaoInviteText());
      setCopiedKey('kakao');
      notify('카카오톡 발송용 성탄 초대문이 복사되었습니다.');
      setTimeout(() => setCopiedKey(''), 2000);
    } catch (_) {
      notify('복사에 실패했습니다.');
    }
  };

  const handleDownloadInviteHtml = () => {
    const ytMatch = youtubeUrl.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
    const ytEmbed = ytMatch
      ? `<div class="video-wrap"><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" frameborder="0" allowfullscreen></iframe></div>`
      : '';
    const mapUrl = `https://map.naver.com/p/search/${encodeURIComponent(form.addressText)}`;
    const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${form.eventTitle} 초대장</title>
<style>
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;background:#140e0b;color:#2a201b;display:flex;justify-content:center;padding:16px}
  .card{width:100%;max-width:420px;background:#fffbf4;border-radius:26px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.55);border:1.5px solid #dfc9a6}
  .hero{position:relative;background:linear-gradient(160deg,#1b4332,#7f1d1d);color:#fff;padding:30px 22px 26px;text-align:center}
  .badge{display:inline-block;padding:5px 14px;border-radius:999px;background:rgba(255,250,240,.94);color:#8b1e24;font-weight:800;font-size:11px;letter-spacing:.12em}
  .hero h1{margin:14px 0 6px;font-size:23px;line-height:1.32}
  .hero p{margin:0;font-size:13.5px;opacity:.92}
  .body{padding:20px}
  .video-wrap{position:relative;padding-bottom:56.25%;height:0;border-radius:16px;overflow:hidden;margin-bottom:16px;background:#000}
  .video-wrap iframe{position:absolute;top:0;left:0;width:100%;height:100%}
  .info{background:#fff;border:1px solid #e7dac6;border-radius:18px;padding:16px;font-size:13.5px;line-height:1.85}
  .info b{color:#1b4332;display:inline-block;width:62px}
  .btns{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
  .btn{display:block;text-align:center;text-decoration:none;padding:12px;border-radius:14px;font-weight:800;font-size:13.5px}
  .btn-main{background:#8b1e24;color:#fff}
  .btn-sub{background:#1b4332;color:#fff}
  .foot{text-align:center;padding:14px 18px 22px;font-size:12px;color:#6c5c52}
</style>
</head>
<body>
  <main class="card">
    <section class="hero">
      <span class="badge">MERRY CHRISTMAS · HAESUNG</span>
      <h1>${form.eventTitle}</h1>
      <p>${form.eventSub} (${form.verse})</p>
    </section>
    <section class="body">
      ${ytEmbed}
      <div class="info">
        <div><b>일시</b> ${form.dateText} ${form.timeText}</div>
        <div><b>장소</b> ${form.placeText}</div>
        <div><b>주소</b> ${form.addressText}</div>
        <div><b>순서</b> ${form.highlights}</div>
      </div>
      <div class="btns">
        <a class="btn btn-main" href="${mapUrl}" target="_blank" rel="noreferrer">지도 길찾기</a>
        <a class="btn btn-sub" href="tel:${form.phoneText.replace(/[^0-9]/g, '')}">전화 문의</a>
      </div>
    </section>
    <footer class="foot">${form.closingText} · 해성교회 유치부 (${form.phoneText})</footer>
  </main>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `해성유치부_성탄모바일초청장.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    notify('모바일 초청장 HTML 파일이 다운로드되었습니다.');
  };

  if (!open) return null;

  const sceneMarkers = [
    { sec: 0.2, label: '01 오프닝' },
    { sec: 4.5, label: '02 타이틀' },
    { sec: 9.0, label: '03 안내' },
    { sec: 13.0, label: '04 엔딩' }
  ];

  return (
    <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5">
      <div className="w-full max-w-[1120px] max-h-[93vh] bg-white dark:bg-slate-950 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        {/* 방송국 마스터링 헤더 */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-[#14110F] via-[#3A1419] to-[#132A1F] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center shrink-0">
              <Film className="w-4.5 h-4.5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] sm:text-[16.5px] font-black tracking-tight truncate">
                  성탄 방송국급 모션 영상 · 초청장 마스터링 스튜디오
                </h2>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 text-[10px] font-mono font-bold">
                  {resolutionKey === 'fhd' ? '1080×1920 FHD' : '720×1280 HD'}
                </span>
              </div>
              <p className="text-[11px] text-amber-100/80 truncate">
                내장 성탄 캐롤 신스 · 4종 시네마 LUT · 쇼츠 세이프존 · 주보 자동 연동
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 컨트롤 바 */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 gap-1">
            <button
              type="button"
              onClick={() => setMode('video')}
              className={`px-3.5 py-1.5 rounded-lg text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'video'
                  ? 'bg-[#9E1B24] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Film className="w-3.5 h-3.5" /> 9:16 방송 모션 영상
            </button>
            <button
              type="button"
              onClick={() => setMode('invite')}
              className={`px-3.5 py-1.5 rounded-lg text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'invite'
                  ? 'bg-[#1E4D32] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> 모바일 초청장 · 공유
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyKakao}
              className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-950 text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedKey === 'kakao' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              카톡 초청문 복사
            </button>
            <button
              type="button"
              onClick={handleDownloadInviteHtml}
              className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-black text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> HTML 저장
            </button>
          </div>
        </div>

        {/* 본문 2단 */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 p-5">
          {/* 좌측 프로덕션 패널 */}
          <div className="lg:col-span-6 space-y-3">
            {/* 1. 영상 화질 · 컬러 그레이딩 LUT · 오디오 마스터링 */}
            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-black text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#9E1B24]" /> 1. 방송 화질 · 시네마 LUT · 캐롤 오디오
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCinematicBars((v) => !v)}
                    className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                      cinematicBars ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    레터박스
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSafeZone((v) => !v)}
                    className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                      showSafeZone ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    쇼츠 세이프존
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">출력 해상도</label>
                  <select
                    value={resolutionKey}
                    onChange={(e) => setResolutionKey(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px] font-bold"
                  >
                    {Object.entries(RESOLUTIONS).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">컬러 그레이딩 LUT</label>
                  <select
                    value={lutKey}
                    onChange={(e) => setLutKey(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px] font-bold"
                  >
                    {Object.values(COLOR_LUTS).map((l) => (
                      <option key={l.id} value={l.id}>{l.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">내장 프로시저럴 성탄 캐롤 (MP3 없이도 자동 합본)</label>
                <select
                  value={builtinTrack}
                  onChange={(e) => {
                    stopPreviewAudio();
                    setBuiltinTrack(e.target.value);
                  }}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px] font-bold"
                >
                  {BUILTIN_TRACKS.map((tr) => (
                    <option key={tr.id} value={tr.id}>{tr.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="h-9 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5 text-[#9E1B24]" />
                  <span>성탄 배경 이미지 변경</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setCustomCover(URL.createObjectURL(f));
                      notify('성탄 배경 이미지가 반영되었습니다.');
                    }}
                  />
                </label>

                <label className="h-9 px-3 rounded-xl border border-dashed border-emerald-400/70 bg-white dark:bg-slate-950 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-emerald-50/40">
                  <Music className="w-3.5 h-3.5 text-[#1E4D32]" />
                  <span className="truncate">{bgmName || '직접 MP3 업로드 (선택)'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setBgmFile(f);
                      setBgmName(f.name);
                      notify('사용자 BGM이 연결되었습니다. 녹화 시 우선 합본됩니다.');
                    }}
                  />
                </label>
              </div>

              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="유튜브 업로드 후 URL 붙여넣기 (HTML 초청장에 자동 임베드)"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px] outline-none"
              />
            </div>

            {/* 2. 자막 & 초대 정보 */}
            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="text-[12px] font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#1E4D32]" /> 2. 자막 · 예배 정보 (영상 · 초청장 동시 동기화)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">오프닝 훅 (0~3.8초)</label>
                  <input
                    type="text"
                    value={form.introHook}
                    onChange={(e) => setForm((p) => ({ ...p, introHook: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">말씀 본문</label>
                  <input
                    type="text"
                    value={form.verse}
                    onChange={(e) => setForm((p) => ({ ...p, verse: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px] font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">메인 타이틀 (3.4~8.4초)</label>
                <input
                  type="text"
                  value={form.eventTitle}
                  onChange={(e) => setForm((p) => ({ ...p, eventTitle: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px] font-bold"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">부제 / 설교 제목</label>
                <input
                  type="text"
                  value={form.eventSub}
                  onChange={(e) => setForm((p) => ({ ...p, eventSub: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">날짜</label>
                  <input
                    type="text"
                    value={form.dateText}
                    onChange={(e) => setForm((p) => ({ ...p, dateText: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">시간</label>
                  <input
                    type="text"
                    value={form.timeText}
                    onChange={(e) => setForm((p) => ({ ...p, timeText: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">장소</label>
                  <input
                    type="text"
                    value={form.placeText}
                    onChange={(e) => setForm((p) => ({ ...p, placeText: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">문의 전화</label>
                  <input
                    type="text"
                    value={form.phoneText}
                    onChange={(e) => setForm((p) => ({ ...p, phoneText: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">특별 순서 (8~12.6초)</label>
                <input
                  type="text"
                  value={form.highlights}
                  onChange={(e) => setForm((p) => ({ ...p, highlights: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px]"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">엔딩 초대 인사 (12.2~15초)</label>
                <input
                  type="text"
                  value={form.closingText}
                  onChange={(e) => setForm((p) => ({ ...p, closingText: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[12px]"
                />
              </div>
            </div>
          </div>

          {/* 우측 방송 프리뷰 모니터 */}
          <div className="lg:col-span-6 flex flex-col items-center justify-start gap-3">
            {mode === 'video' ? (
              <>
                <div className="relative rounded-[28px] p-2 bg-slate-950 shadow-2xl border-4 border-slate-800">
                  <canvas
                    ref={canvasRef}
                    width={res.w}
                    height={res.h}
                    className="w-[270px] sm:w-[304px] aspect-[9/16] rounded-[20px] block bg-black"
                  />
                  {isRecording && (
                    <div className="absolute inset-2 rounded-[20px] bg-black/55 flex flex-col items-center justify-center text-white gap-2">
                      <span className="px-3.5 py-1 rounded-full bg-rose-600 text-[12px] font-black font-mono animate-pulse">
                        MASTERING · {recordPct}%
                      </span>
                      <span className="text-[11px] opacity-85">오디오·영상 합본 인코딩 중 (15초)</span>
                    </div>
                  )}
                </div>

                {/* 씬 마커 퀵 점프 */}
                <div className="w-full max-w-[350px] grid grid-cols-4 gap-1">
                  {sceneMarkers.map((sm) => (
                    <button
                      key={sm.label}
                      type="button"
                      disabled={isRecording}
                      onClick={() => {
                        setIsPlaying(false);
                        setCurrentSec(sm.sec);
                        drawFrame(sm.sec, false);
                      }}
                      className="py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {sm.label}
                    </button>
                  ))}
                </div>

                {/* 타임라인 컨트롤 + 내장 캐롤 청취 + 마스터링 다운로드 */}
                <div className="w-full max-w-[350px] space-y-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isRecording}
                      onClick={() => setIsPlaying((p) => !p)}
                      className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                      title={isPlaying ? '일시정지' : '재생'}
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      disabled={isRecording}
                      onClick={togglePreviewAudio}
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${
                        previewAudioOn
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                      title="내장 성탄 캐롤 미리듣기"
                    >
                      {previewAudioOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={TOTAL_SEC}
                      step={0.1}
                      value={currentSec}
                      disabled={isRecording}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setIsPlaying(false);
                        setCurrentSec(val);
                        drawFrame(val, false);
                      }}
                      className="flex-1 accent-[#9E1B24]"
                    />
                    <span className="text-[11px] font-mono font-bold w-14 text-right tabular-nums">
                      {currentSec.toFixed(1)}s
                    </span>
                    <button
                      type="button"
                      disabled={isRecording}
                      onClick={() => {
                        setCurrentSec(0);
                        setIsPlaying(true);
                      }}
                      className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                      title="처음부터 재생"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={handleRecordVideo}
                    className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#8B1E24] to-[#B0242E] hover:opacity-95 text-white text-[13px] font-black shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    {isRecording
                      ? `방송 마스터 영상 렌더링 중 (${recordPct}%)`
                      : `${resolutionKey === 'fhd' ? '1080p Full HD' : '720p HD'} 오디오 합본 영상 다운로드`}
                  </button>
                </div>
              </>
            ) : (
              /* 모바일 초청장 프리뷰 (이모지 0%) */
              <div className="w-[330px] rounded-[34px] p-2.5 bg-slate-950 shadow-2xl border-4 border-slate-800">
                <div className="rounded-[26px] overflow-hidden bg-[#FFFBF4] text-[#2A201B] max-h-[560px] overflow-y-auto">
                  <div className="relative h-[220px] bg-slate-900 overflow-hidden">
                    {customCover ? (
                      <img src={customCover} alt="성탄 초청장 표지" className="w-full h-full object-cover" />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/25 to-black/35 flex flex-col justify-between p-4 text-white">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-[#8B1E24] text-[9.5px] font-mono font-black tracking-wider">
                          MERRY CHRISTMAS
                        </span>
                        {logoSrc && (
                          <img src={logoSrc} alt="해성교회" className="h-5 bg-white/95 px-1.5 py-0.5 rounded-full object-contain" />
                        )}
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-amber-200">{form.introHook}</div>
                        <div className="text-[18px] font-black leading-snug mt-0.5">{form.eventTitle}</div>
                        <div className="text-[11px] opacity-90 mt-0.5">{form.eventSub}</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="p-3.5 rounded-2xl bg-white border border-amber-200/80 space-y-2 text-[12px]">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" />
                        <span className="font-bold">{form.dateText}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#1E4D32] shrink-0" />
                        <span className="font-bold">{form.timeText}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#9E1B24] shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold">{form.placeText}</div>
                          <div className="text-[11px] text-slate-500">{form.addressText}</div>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-dashed border-amber-200 text-[11.5px] font-semibold text-[#1E4D32] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>{form.highlights}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`https://map.naver.com/p/search/${encodeURIComponent(form.addressText)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 rounded-xl bg-[#1E4D32] text-white text-[11.5px] font-black flex items-center justify-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" /> 지도 길찾기
                      </a>
                      <a
                        href={data.songQrUrl || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 rounded-xl bg-[#9E1B24] text-white text-[11.5px] font-black flex items-center justify-center gap-1"
                      >
                        <Music className="w-3 h-3" /> 찬양 미리듣기
                      </a>
                    </div>

                    <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2">
                      <div className="text-[11.5px] font-black text-[#9E1B24]">참석 알림 남기기 (미리보기)</div>
                      {rsvpDone ? (
                        <div className="text-[11.5px] font-bold text-[#1E4D32] py-1 flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>{rsvpName || '어린이'} 가정 ({rsvpCount}) 반갑게 기다릴게요.</span>
                        </div>
                      ) : (
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={rsvpName}
                            onChange={(e) => setRsvpName(e.target.value)}
                            placeholder="어린이 이름"
                            className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-amber-200 bg-white text-[11px]"
                          />
                          <select
                            value={rsvpCount}
                            onChange={(e) => setRsvpCount(e.target.value)}
                            className="h-8 px-1.5 rounded-lg border border-amber-200 bg-white text-[11px]"
                          >
                            <option>2명 (부모+아이)</option>
                            <option>3명 가족</option>
                            <option>4명 이상</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => setRsvpDone(true)}
                            className="h-8 px-2.5 rounded-lg bg-[#9E1B24] text-white text-[11px] font-black cursor-pointer"
                          >
                            확인
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
