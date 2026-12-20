// src/components/BlossomSocialStudio.js
// 블라썸토퍼 아틀리에 Pro v10.0 — 실전 인스타 릴스 멀티씬 타임라인 · WebAudio/MP3 BGM 믹싱 · 4:5 카드뉴스 일괄 출력 스튜디오
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Film,
  Hash,
  Image as ImageIcon,
  Layers,
  Music,
  Play,
  Plus,
  Scissors,
  Shield,
  Square,
  Trash2,
  Upload,
  Video
} from 'lucide-react';
import { buildIllustratorSvgString } from './BlossomCraftEngine';

const SNS_FORMATS = [
  { id: 'reels', label: '릴스 · 스토리', ratio: '9:16', w: 1080, h: 1920, desc: '세로 풀화면' },
  { id: 'feed_45', label: '피드 카드뉴스', ratio: '4:5', w: 1080, h: 1350, desc: '인스타 최적' },
  { id: 'feed_11', label: '피드 정사각', ratio: '1:1', w: 1080, h: 1080, desc: '클래식 컷' },
  { id: 'youtube', label: '유튜브 · 배너', ratio: '16:9', w: 1920, h: 1080, desc: '가로 와이드' }
];

const SNS_THEMES = [
  { id: 'warm_linen', label: '웜 리넨 페이퍼', bg1: '#FAF4EC', bg2: '#EFE4D6', card: '#FFFDF9', text: '#2C2623', badge: '#C47B6A' },
  { id: 'terracotta', label: '더스티 테라코타', bg1: '#C47B6A', bg2: '#A25B4B', card: '#FFFDF9', text: '#FFFFFF', badge: '#3A322E' },
  { id: 'sage_atelier', label: '세이지 아틀리에', bg1: '#EEF3EE', bg2: '#DCE5DD', card: '#FFFFFF', text: '#263029', badge: '#6E8974' },
  { id: 'espresso_dark', label: '에스프레소 다크', bg1: '#1E1A18', bg2: '#2D2622', card: '#25201D', text: '#F5EFE8', badge: '#C47B6A' }
];

const MOTION_PRESETS = [
  { id: 'zoom_in', label: '서서히 줌인' },
  { id: 'zoom_out', label: '서서히 줌아웃' },
  { id: 'pan_lr', label: '좌→우 패닝' },
  { id: 'static', label: '고정' }
];

const TRANSITION_PRESETS = [
  { id: 'fade', label: '소프트 페이드' },
  { id: 'slide', label: '슬라이드 전환' },
  { id: 'cut', label: '바로 컷' }
];

const CATEGORY_HASHTAGS = {
  glass_art: '#블라썸토퍼 #글라스아트 #스테인드글라스 #김포공방 #원데이클래스 #글라스아트도안 #썬캐처만들기 #김포데이트 #공방체험',
  topper: '#블라썸토퍼 #케이크토퍼 #페이퍼크래프트 #김포공방 #주문제작토퍼 #토퍼도안 #파티소품 #기념일준비 #핸드메이드',
  birthday_topper: '#블라썸토퍼 #생일토퍼 #생일케이크토퍼 #HBD토퍼 #김포공방 #생일파티준비 #맞춤토퍼 #케이크데코',
  anniversary_topper: '#블라썸토퍼 #기념일토퍼 #웨딩토퍼 #백일토퍼 #김포공방 #특별한선물 #커스텀토퍼 #감성토퍼',
  shrinkles: '#블라썸토퍼 #슈링클스 #슈링클스키링 #키링만들기 #UV레진 #김포공방 #원데이클래스 #어린이체험 #커스텀키링',
  jesmonite: '#블라썸토퍼 #제스모나이트 #테라조트레이 #오브제만들기 #김포공방 #인테리어소품 #원데이클래스 #핸드메이드오브제',
  foaming_ceramic: '#블라썸토퍼 #발포세라믹 #세라믹오브제 #김포공방 #감성소품 #원데이클래스 #공방체험 #인테리어오브제'
};

function mkSceneId() {
  return `sc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
}

function loadImgAsync(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// 순수 브라우저 WebAudio 어쿠스틱 웜 코드 BGM 생성기 (릴스 MediaRecorder 스트림에 실시간 믹싱!)
function startAtelierAmbientBgm(audioCtx, destNode, totalSec = 10) {
  const now = audioCtx.currentTime;
  const master = audioCtx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.linearRampToValueAtTime(0.24, now + 0.6);
  master.gain.setValueAtTime(0.24, now + Math.max(1, totalSec - 1.2));
  master.gain.linearRampToValueAtTime(0.0001, now + totalSec);
  master.connect(destNode);

  const chords = [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 392.0]   // G6
  ];
  const barSec = 2.4;
  const oscs = [];
  for (let t = 0; t < totalSec; t += barSec) {
    const ch = chords[Math.floor(t / barSec) % chords.length];
    ch.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const lp = audioCtx.createBiquadFilter();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + t);
      lp.type = 'lowpass';
      lp.frequency.value = 1150;
      const startAt = now + t + idx * 0.14;
      const dur = Math.min(barSec, totalSec - t);
      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.25 : 0.14, startAt + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur + 0.2);
      osc.connect(lp);
      lp.connect(g);
      g.connect(master);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.25);
      oscs.push(osc);
    });
  }
  return () => {
    oscs.forEach((o) => { try { o.stop(); } catch (_) {} });
    try { master.disconnect(); } catch (_) {}
  };
}

export default function BlossomSocialStudio({
  project,
  categoryId = 'glass_art',
  categoryLabel = '글라스아트',
  logoDataUrl = '',
  isDark = false,
  onNotify
}) {
  const steps = project?.steps || [];
  const [formatId, setFormatId] = useState('reels');
  const [themeId, setThemeId] = useState('warm_linen');
  const [transitionId, setTransitionId] = useState('fade');
  const [showSafeZone, setShowSafeZone] = useState(true);

  const [brandHandle, setBrandHandle] = useState('@blossom_topper_');
  const [cropZoom, setCropZoom] = useState(100);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);

  // 멀티 씬 타임라인 (각 씬: blueprint step / photo / video + 개별 자막·배지·재생시간·모션)
  const buildDefaultScenes = () => {
    const title = project?.title || `${categoryLabel} 신상 도안`;
    const base = [];
    if (steps.length > 1) {
      steps.forEach((st, idx) => {
        base.push({
          id: mkSceneId(),
          kind: 'blueprint',
          stepIdx: idx,
          photoSrc: '',
          badge: `STEP ${String(idx + 1).padStart(2, '0')}`,
          headline: idx === 0 ? title : (st.title?.replace(/^\d+\s*·?\s*/, '') || `${idx + 1}단계 작업`),
          subcopy: idx === steps.length - 1 ? `${categoryLabel} 원데이클래스 · 주문제작` : (st.materials || '블라썸토퍼 공방 자체 도안'),
          duration: 2.2,
          motion: idx % 2 === 0 ? 'zoom_in' : 'zoom_out'
        });
      });
    } else {
      base.push(
        { id: mkSceneId(), kind: 'blueprint', stepIdx: 0, photoSrc: '', badge: 'ATELIER DRAFT', headline: title, subcopy: `${categoryLabel} 도안 설계 과정`, duration: 2.5, motion: 'zoom_in' },
        { id: mkSceneId(), kind: 'blueprint', stepIdx: 0, photoSrc: '', badge: 'ONE-DAY CLASS', headline: '나만의 감성 작품 완성', subcopy: '김포 블라썸토퍼 공방 · 초보자 환영', duration: 2.5, motion: 'zoom_out' },
        { id: mkSceneId(), kind: 'blueprint', stepIdx: 0, photoSrc: '', badge: 'BOOKING OPEN', headline: '원데이 · 외부출강 문의', subcopy: '프로필 링크 또는 DM으로 편하게 문의하세요', duration: 2.5, motion: 'pan_lr' }
      );
    }
    return base;
  };

  const [scenes, setScenes] = useState(buildDefaultScenes);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);

  // 배경 BGM 설정 ('synth' 내장 어쿠스틱 | 'file' MP3 업로드 | 'none')
  const [bgmMode, setBgmMode] = useState('synth');
  const [bgmFileUrl, setBgmFileUrl] = useState('');
  const [bgmFileName, setBgmFileName] = useState('');

  // 영상 컷팅 모드(선택적)
  const [videoSrc, setVideoSrc] = useState('');
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(8);

  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [copiedHash, setCopiedHash] = useState(false);

  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const bgmInputRef = useRef(null);
  const hiddenVideoRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const imgCacheRef = useRef(new Map());

  const fmt = SNS_FORMATS.find((f) => f.id === formatId) || SNS_FORMATS[0];
  const thm = SNS_THEMES.find((t) => t.id === themeId) || SNS_THEMES[0];
  const safeSceneIdx = Math.min(activeSceneIdx, Math.max(0, scenes.length - 1));
  const activeScene = scenes[safeSceneIdx] || scenes[0];
  const totalTimelineSec = useMemo(() => Number(scenes.reduce((s, sc) => s + (Number(sc.duration) || 2.2), 0).toFixed(1)), [scenes]);

  const hashtags = useMemo(() => CATEGORY_HASHTAGS[categoryId] || CATEGORY_HASHTAGS.glass_art, [categoryId]);
  const captionText = useMemo(() => {
    const first = scenes[0] || {};
    return `${first.headline || project?.title || '블라썸 공방'}\n${first.subcopy || `${categoryLabel} 원데이클래스`}\n\n문의 및 클래스 예약은 DM 또는 프로필 링크로 편하게 연락 주세요.\n${brandHandle}\n\n${hashtags}`;
  }, [scenes, project?.title, categoryLabel, brandHandle, hashtags]);

  const updateActiveScene = (patch) => {
    setScenes((prev) => prev.map((sc, i) => (i === safeSceneIdx ? { ...sc, ...patch } : sc)));
  };

  const addScene = (kind = 'blueprint', photoDataUrl = '') => {
    const nextIdx = scenes.length;
    const item = {
      id: mkSceneId(),
      kind,
      stepIdx: Math.max(0, Math.min(steps.length - 1, nextIdx)),
      photoSrc: photoDataUrl,
      badge: `SCENE ${String(nextIdx + 1).padStart(2, '0')}`,
      headline: project?.title || `${categoryLabel} 작품`,
      subcopy: '블라썸토퍼 공방 · 김포 원데이클래스',
      duration: 2.2,
      motion: 'zoom_in'
    };
    setScenes((prev) => [...prev, item]);
    setActiveSceneIdx(scenes.length);
  };

  const moveScene = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= scenes.length) return;
    setScenes((prev) => {
      const next = [...prev];
      const [m] = next.splice(idx, 1);
      next.splice(target, 0, m);
      return next;
    });
    setActiveSceneIdx(target);
  };

  const deleteScene = (idx) => {
    if (scenes.length <= 1) return onNotify?.('최소 1개 씬은 유지되어야 합니다.');
    setScenes((prev) => prev.filter((_, i) => i !== idx));
    setActiveSceneIdx(Math.max(0, idx - 1));
  };

  const getSceneMediaImg = async (sc) => {
    if (!sc) return null;
    if (sc.kind === 'photo' && sc.photoSrc) {
      if (imgCacheRef.current.has(sc.photoSrc)) return imgCacheRef.current.get(sc.photoSrc);
      const im = await loadImgAsync(sc.photoSrc);
      if (im) imgCacheRef.current.set(sc.photoSrc, im);
      return im;
    }
    if (project) {
      const stepKey = `bp_${project.id}_${sc.stepIdx}_${project.updatedAt || ''}`;
      if (imgCacheRef.current.has(stepKey)) return imgCacheRef.current.get(stepKey);
      const svgStr = buildIllustratorSvgString(project, sc.stepIdx ?? steps.length - 1, false, { blueprintOnly: false });
      const url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }));
      const im = await loadImgAsync(url);
      URL.revokeObjectURL(url);
      if (im) imgCacheRef.current.set(stepKey, im);
      return im;
    }
    return null;
  };

  // 지정 씬 + 진행률(0~1)을 실제 해상도 캔버스에 모션(Ken Burns)·자막·로고와 함께 렌더링
  const drawSceneFrame = async (canvasEl, sc, progress01 = 0.5, alphaOverride = 1, slideXOffset = 0, useVideoEl = null) => {
    if (!canvasEl || !sc) return;
    const W = fmt.w, H = fmt.h;
    if (canvasEl.width !== W || canvasEl.height !== H) {
      canvasEl.width = W;
      canvasEl.height = H;
    }
    const ctx = canvasEl.getContext('2d');
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alphaOverride));
    ctx.translate(slideXOffset, 0);

    // 1. 웜 파스텔 배경 그라데이션
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, thm.bg1);
    grad.addColorStop(1, thm.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 2. 중앙 아트 프레임
    const padX = Math.round(W * 0.075);
    const frameY = fmt.id === 'reels' ? Math.round(H * 0.145) : Math.round(H * 0.13);
    const frameW = W - padX * 2;
    const frameH = fmt.id === 'reels' ? Math.round(H * 0.56) : fmt.id === 'youtube' ? Math.round(H * 0.62) : Math.round(H * 0.58);

    ctx.save();
    ctx.shadowColor = 'rgba(44, 38, 35, 0.14)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = thm.card;
    ctx.beginPath();
    ctx.roundRect(padX, frameY, frameW, frameH, 34);
    ctx.fill();
    ctx.restore();

    // Ken Burns 줌/패닝 모션 계산
    const baseZoom = (Number(cropZoom) || 100) / 100;
    let motionScale = 1.0;
    let motionPanX = 0;
    if (sc.motion === 'zoom_in') motionScale = 1.0 + progress01 * 0.11;
    else if (sc.motion === 'zoom_out') motionScale = 1.11 - progress01 * 0.11;
    else if (sc.motion === 'pan_lr') { motionScale = 1.08; motionPanX = (progress01 - 0.5) * frameW * 0.08; }

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, frameY, frameW, frameH, 34);
    ctx.clip();

    const offX = (Number(cropOffsetX) || 0) * (frameW / 100) + motionPanX;
    const offY = (Number(cropOffsetY) || 0) * (frameH / 100);

    if (useVideoEl && useVideoEl.readyState >= 2) {
      const vw = useVideoEl.videoWidth || 1080, vh = useVideoEl.videoHeight || 1920;
      const scFit = Math.max(frameW / vw, frameH / vh) * baseZoom * motionScale;
      const dw = vw * scFit, dh = vh * scFit;
      ctx.drawImage(useVideoEl, padX + (frameW - dw) / 2 + offX, frameY + (frameH - dh) / 2 + offY, dw, dh);
    } else {
      const im = await getSceneMediaImg(sc);
      if (im) {
        const scFit = (sc.kind === 'photo' ? Math.max(frameW / im.width, frameH / im.height) : Math.min((frameW * 0.88) / im.width, (frameH * 0.88) / im.height)) * baseZoom * motionScale;
        const dw = im.width * scFit, dh = im.height * scFit;
        ctx.drawImage(im, padX + (frameW - dw) / 2 + offX, frameY + (frameH - dh) / 2 + offY, dw, dh);
      }
    }
    ctx.restore();

    // 3. 상단 배지
    const badgeTxt = sc.badge || 'BLOSSOM TOPPER';
    ctx.font = `700 ${Math.round(W * 0.025)}px 'Pretendard', sans-serif`;
    const bw = ctx.measureText(badgeTxt).width + 44;
    const bh = Math.round(W * 0.056);
    const bx = padX, by = Math.round(frameY - bh - 22);
    ctx.fillStyle = thm.badge;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, bh / 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeTxt, bx + 22, by + bh / 2 + 1);

    // 우상단 브랜드 로고 / 핸들
    ctx.fillStyle = thm.text;
    ctx.textAlign = 'right';
    ctx.font = `700 ${Math.round(W * 0.026)}px 'Pretendard', sans-serif`;
    ctx.fillText(brandHandle || '@blossom_topper_', W - padX, by + bh / 2 + 1);
    ctx.textAlign = 'left';

    // 4. 하단 타이포그래피
    const textStartY = frameY + frameH + Math.round(H * 0.042);
    ctx.fillStyle = thm.text;
    ctx.font = `800 ${Math.round(W * 0.048)}px 'Pretendard', sans-serif`;
    ctx.fillText(String(sc.headline || '').slice(0, 24), padX, textStartY);

    ctx.globalAlpha = Math.max(0, Math.min(1, alphaOverride * 0.8));
    ctx.font = `500 ${Math.round(W * 0.03)}px 'Pretendard', sans-serif`;
    ctx.fillText(String(sc.subcopy || '').slice(0, 38), padX, textStartY + Math.round(W * 0.064));
    ctx.restore();
  };

  // 현재 씬 실시간 캔버스 프리뷰 갱신
  useEffect(() => {
    if (isPreviewPlaying) return;
    if (previewCanvasRef.current && activeScene) {
      drawSceneFrame(previewCanvasRef.current, activeScene, 0.45, 1, 0, activeScene.kind === 'video' ? hiddenVideoRef.current : null);
    }
  });

  // 실시간 타임라인 애니메이션 프리뷰 재생
  useEffect(() => {
    if (!isPreviewPlaying) return undefined;
    let alive = true;
    let rafId = 0;
    const startMs = performance.now();
    const totalMs = Math.max(1000, totalTimelineSec * 1000);

    const tick = async (now) => {
      if (!alive) return;
      const elapsed = (now - startMs) % totalMs;
      let acc = 0;
      let curIdx = 0;
      let localP = 0;
      for (let i = 0; i < scenes.length; i++) {
        const dMs = (Number(scenes[i].duration) || 2.2) * 1000;
        if (elapsed <= acc + dMs || i === scenes.length - 1) {
          curIdx = i;
          localP = Math.max(0, Math.min(1, (elapsed - acc) / Math.max(1, dMs)));
          break;
        }
        acc += dMs;
      }
      if (previewCanvasRef.current && scenes[curIdx]) {
        await drawSceneFrame(previewCanvasRef.current, scenes[curIdx], localP, 1, 0);
      }
      if (alive) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(rafId); };
  }, [isPreviewPlaying, scenes, totalTimelineSec, formatId, themeId]);

  // 현재 씬 고화질 PNG 1장 저장
  const handleDownloadCurrentPng = async () => {
    const off = document.createElement('canvas');
    await drawSceneFrame(off, activeScene, 0.5);
    const a = document.createElement('a');
    a.href = off.toDataURL('image/png');
    a.download = `Blossom_IG_${fmt.id}_S${String(safeSceneIdx + 1).padStart(2, '0')}.png`;
    a.click();
    onNotify?.(`현재 씬(${fmt.w}×${fmt.h}) 고화질 PNG가 저장되었습니다.`);
  };

  // 전체 타임라인 카드뉴스(4:5 / 1:1) PNG 일괄 다운로드
  const handleBatchDownloadCards = async () => {
    const off = document.createElement('canvas');
    for (let i = 0; i < scenes.length; i++) {
      await drawSceneFrame(off, scenes[i], 0.5);
      const a = document.createElement('a');
      a.href = off.toDataURL('image/png');
      a.download = `Blossom_Card_${String(i + 1).padStart(2, '0')}_${fmt.ratio.replace(':', 'x')}.png`;
      a.click();
      await new Promise((r) => setTimeout(r, 220));
    }
    onNotify?.(`카드뉴스 총 ${scenes.length}장 고화질 PNG 일괄 저장 완료!`);
  };

  // 멀티 씬 타임라인 + WebAudio/MP3 BGM 실시간 믹싱 30fps 릴스 영상 인코딩
  const handleExportReelsVideo = async () => {
    if (typeof MediaRecorder === 'undefined') {
      return onNotify?.('이 브라우저는 영상 인코딩을 지원하지 않습니다. PC Chrome/Edge를 사용해 주세요.');
    }
    setIsPreviewPlaying(false);
    setIsRecording(true);
    setRecordProgress(3);

    let audioCtx = null;
    let stopBgmFn = null;
    let bgmEl = null;

    try {
      const recCanvas = document.createElement('canvas');
      recCanvas.width = fmt.w;
      recCanvas.height = fmt.h;
      const videoStream = recCanvas.captureStream(30);
      const tracksOut = [...videoStream.getVideoTracks()];

      // BGM 오디오 트랙 결합
      const totalSec = videoSrc && activeScene?.kind === 'video'
        ? Math.max(1.5, Math.min(videoDuration || 8, trimEnd) - Math.max(0, trimStart))
        : Math.max(2, totalTimelineSec);

      if (bgmMode !== 'none') {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          audioCtx = new AC();
          const audioDest = audioCtx.createMediaStreamDestination();
          if (bgmMode === 'file' && bgmFileUrl) {
            bgmEl = new Audio(bgmFileUrl);
            bgmEl.crossOrigin = 'anonymous';
            const srcNode = audioCtx.createMediaElementSource(bgmEl);
            const gainNode = audioCtx.createGain();
            gainNode.gain.value = 0.7;
            srcNode.connect(gainNode);
            gainNode.connect(audioDest);
            await bgmEl.play().catch(() => {});
          } else {
            stopBgmFn = startAtelierAmbientBgm(audioCtx, audioDest, totalSec + 0.5);
          }
          tracksOut.push(...audioDest.stream.getAudioTracks());
        }
      }

      const mixedStream = new MediaStream(tracksOut);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';
      const chunks = [];
      const mr = new MediaRecorder(mixedStream, mime ? { mimeType: mime, videoBitsPerSecond: 6000000 } : { videoBitsPerSecond: 6000000 });
      mr.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };

      const donePromise = new Promise((resolve) => {
        mr.onstop = () => {
          const blob = new Blob(chunks, { type: mime || 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Blossom_Reels_${fmt.ratio.replace(':', 'x')}_${Date.now()}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          resolve();
        };
      });

      mr.start();

      if (activeScene?.kind === 'video' && hiddenVideoRef.current && videoSrc) {
        const v = hiddenVideoRef.current;
        const startS = Math.max(0, Number(trimStart) || 0);
        const endS = Math.max(startS + 1, Math.min(videoDuration || 8, Number(trimEnd) || 8));
        v.muted = true;
        v.currentTime = startS;
        await v.play();
        await new Promise((res) => {
          const step = () => {
            if (v.currentTime >= endS || v.ended) { v.pause(); res(); return; }
            drawSceneFrame(recCanvas, activeScene, (v.currentTime - startS) / Math.max(0.5, endS - startS), 1, 0, v);
            setRecordProgress(Math.min(99, Math.round(((v.currentTime - startS) / Math.max(0.5, endS - startS)) * 100)));
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      } else {
        // 멀티 씬 30fps 부드러운 모션 + 전환 렌더링
        const fps = 30;
        const frameInterval = 1000 / fps;
        let elapsedTotal = 0;
        const totalMs = totalSec * 1000;

        for (let i = 0; i < scenes.length; i++) {
          const sc = scenes[i];
          const durMs = Math.max(800, (Number(sc.duration) || 2.2) * 1000);
          const frames = Math.max(12, Math.round((durMs / 1000) * fps));
          for (let f = 0; f < frames; f++) {
            const t0 = performance.now();
            const p = f / Math.max(1, frames - 1);
            let alpha = 1;
            let slideX = 0;
            if (transitionId === 'fade' && f < 8) alpha = (f + 1) / 8;
            if (transitionId === 'slide' && f < 10) slideX = Math.round((1 - (f + 1) / 10) * fmt.w * 0.25);
            await drawSceneFrame(recCanvas, sc, p, alpha, slideX);
            elapsedTotal += frameInterval;
            setRecordProgress(Math.min(99, Math.round((elapsedTotal / totalMs) * 100)));
            const wait = Math.max(0, frameInterval - (performance.now() - t0));
            if (wait > 2) await new Promise((r) => setTimeout(r, wait));
          }
        }
      }

      mr.stop();
      await donePromise;
      onNotify?.(`${scenes.length}개 씬 ${fmt.ratio} 릴스 영상(${bgmMode === 'none' ? '무음' : 'BGM 포함'}) 저장 완료!`);
    } catch (err) {
      onNotify?.(err?.message || '릴스 영상 생성 중 오류가 발생했습니다.');
    } finally {
      if (stopBgmFn) stopBgmFn();
      if (bgmEl) { try { bgmEl.pause(); } catch (_) {} }
      if (audioCtx) { try { audioCtx.close(); } catch (_) {} }
      setIsRecording(false);
      setRecordProgress(0);
    }
  };

  const copyHashtags = () => {
    navigator.clipboard?.writeText(captionText);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1800);
    onNotify?.('인스타그램 홍보 본문과 해시태그가 복사되었습니다.');
  };

  const ui = isDark
    ? {
        bg: 'bg-[#141210] text-[#F4EFEA]',
        card: 'bg-[#1C1917] border-white/[0.08]',
        panel: 'bg-[#24201D] border-white/[0.08]',
        muted: 'text-[#A3978F]',
        btn: 'bg-white/[0.05] hover:bg-white/[0.10] border-white/[0.09] text-[#EFEAE4]',
        btnPri: 'bg-[#C47B6A] hover:bg-[#B26A59] text-white border-transparent font-bold',
        btnDark: 'bg-[#F4EFEA] text-[#2C2623] font-bold',
        input: 'bg-[#24201D] border-white/[0.12] text-[#F4EFEA] placeholder:text-[#786C65]'
      }
    : {
        bg: 'bg-[#F8F4EE] text-[#2C2623]',
        card: 'bg-[#FFFDF9] border-[#E6DDD3]',
        panel: 'bg-[#F2ECE4] border-[#E6DDD3]',
        muted: 'text-[#786C65]',
        btn: 'bg-[#FAF6F0] hover:bg-[#F2ECE4] border-[#E6DDD3] text-[#4E443E]',
        btnPri: 'bg-[#C47B6A] hover:bg-[#B26A59] text-white border-transparent font-bold',
        btnDark: 'bg-[#3A322E] hover:bg-[#4A403B] text-white font-bold',
        input: 'bg-[#FFFFFF] border-[#D8CDC2] text-[#2C2623] placeholder:text-[#A3978F]'
      };

  return (
    <div className={`h-full w-full overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${ui.bg}`}>
      <input ref={photoInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => {
        const list = Array.from(e.target.files || []);
        list.forEach((f, idx) => {
          const r = new FileReader();
          r.onload = () => {
            const src = String(r.result || '');
            if (idx === 0 && activeScene && !activeScene.photoSrc && activeScene.kind === 'photo') {
              updateActiveScene({ photoSrc: src, kind: 'photo' });
            } else {
              addScene('photo', src);
            }
          };
          r.readAsDataURL(f);
        });
        e.target.value = '';
      }} />
      <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const u = URL.createObjectURL(f);
        setVideoSrc(u);
        updateActiveScene({ kind: 'video' });
        e.target.value = '';
      }} />
      <input ref={bgmInputRef} type="file" accept="audio/*" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        if (bgmFileUrl) { try { URL.revokeObjectURL(bgmFileUrl); } catch (_) {} }
        setBgmFileUrl(URL.createObjectURL(f));
        setBgmFileName(f.name);
        setBgmMode('file');
        onNotify?.(`[${f.name}] 릴스 배경음악(BGM)으로 연결되었습니다.`);
        e.target.value = '';
      }} />
      {videoSrc && (
        <video
          ref={hiddenVideoRef}
          src={videoSrc}
          className="hidden"
          playsInline
          muted
          onLoadedMetadata={(e) => {
            const dur = Math.floor(e.currentTarget.duration || 8);
            setVideoDuration(dur);
            setTrimStart(0);
            setTrimEnd(Math.min(12, Math.max(2, dur)));
          }}
        />
      )}

      {/* 좌측 5칸: 멀티 씬 타임라인 + 씬 편집 + BGM + 원터치 출력 */}
      <aside className={`lg:col-span-5 border-b lg:border-b-0 lg:border-r p-4 overflow-y-auto space-y-4 ${ui.card}`}>
        {/* 1. 규격 & 파스텔 테마 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-extrabold">1. 규격 및 아틀리에 톤</span>
            <span className={`text-[10.5px] font-mono ${ui.muted}`}>{fmt.w} × {fmt.h}px</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {SNS_FORMATS.map((f) => (
              <button key={f.id} type="button" onClick={() => setFormatId(f.id)} className={`p-2 rounded-xl border text-left cursor-pointer ${formatId === f.id ? ui.btnPri : ui.btn}`}>
                <div className="text-[11.5px] font-bold">{f.label}</div>
                <div className="text-[10px] opacity-80 font-mono">{f.ratio}</div>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {SNS_THEMES.map((t) => (
              <button key={t.id} type="button" onClick={() => setThemeId(t.id)} className={`h-8 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${themeId === t.id ? 'border-[#C47B6A] ring-1 ring-[#C47B6A]/40' : ''} ${ui.btn}`}>
                <span className="w-3 h-3 rounded-full border border-black/15 shrink-0" style={{ backgroundColor: t.bg1 }} />
                <span className="truncate">{t.label.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 2. 멀티 씬 타임라인 스토리보드 (실제 추가/순서이동/삭제/개별 편집) */}
        <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-extrabold inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#C47B6A]" /> 2. 릴스 멀티 씬 타임라인 ({scenes.length}씬 · {totalTimelineSec}초)
            </span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => addScene('blueprint')} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Plus className="w-3 h-3" /> 도안씬</button>
              <button type="button" onClick={() => photoInputRef.current?.click()} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><ImageIcon className="w-3 h-3" /> 사진씬</button>
              <button type="button" onClick={() => videoInputRef.current?.click()} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Video className="w-3 h-3" /> 영상</button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[168px] overflow-y-auto pr-0.5">
            {scenes.map((sc, idx) => {
              const isAct = idx === safeSceneIdx;
              return (
                <div
                  key={sc.id}
                  onClick={() => setActiveSceneIdx(idx)}
                  className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    isAct ? 'border-[#C47B6A] bg-[#C47B6A]/10' : ui.card
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-lg font-mono text-[10.5px] font-bold flex items-center justify-center shrink-0 ${isAct ? 'bg-[#C47B6A] text-white' : ui.panel}`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-bold truncate">{sc.headline || '제목 없음'}</div>
                      <div className={`text-[10px] font-mono ${ui.muted}`}>
                        {sc.kind === 'photo' ? '사진' : sc.kind === 'video' ? '영상' : `도안 L${(sc.stepIdx || 0) + 1}`} · {sc.duration}초 · {MOTION_PRESETS.find((m) => m.id === sc.motion)?.label}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => moveScene(idx, -1)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                    <button type="button" onClick={() => moveScene(idx, 1)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                    <button type="button" onClick={() => deleteScene(idx)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. 선택된 씬 세부 편집 */}
        {activeScene && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-extrabold">3. 씬 #{safeSceneIdx + 1} 자막 · 모션 설정</span>
              {activeScene.kind === 'blueprint' && steps.length > 1 && (
                <select value={activeScene.stepIdx || 0} onChange={(e) => updateActiveScene({ stepIdx: Number(e.target.value) })} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold outline-none ${ui.input}`}>
                  {steps.map((st, i) => <option key={st.id} value={i}>레이어 L{i + 1}: {st.title || `단계 ${i + 1}`}</option>)}
                </select>
              )}
            </div>

            <div className="grid grid-cols-12 gap-1.5">
              <input type="text" value={activeScene.badge || ''} onChange={(e) => updateActiveScene({ badge: e.target.value })} placeholder="상단 배지" className={`col-span-5 h-8.5 px-2.5 rounded-xl border text-[11.5px] font-bold outline-none ${ui.input}`} />
              <input type="text" value={brandHandle} onChange={(e) => setBrandHandle(e.target.value)} placeholder="@계정" className={`col-span-7 h-8.5 px-2.5 rounded-xl border text-[11.5px] font-mono outline-none ${ui.input}`} />
            </div>
            <input type="text" value={activeScene.headline || ''} onChange={(e) => updateActiveScene({ headline: e.target.value })} placeholder="씬 메인 카피" className={`w-full h-9 px-3 rounded-xl border text-[12.5px] font-bold outline-none ${ui.input}`} />
            <input type="text" value={activeScene.subcopy || ''} onChange={(e) => updateActiveScene({ subcopy: e.target.value })} placeholder="씬 서브 카피" className={`w-full h-8.5 px-3 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />

            <div className="grid grid-cols-3 gap-1.5 text-[10.5px]">
              <label className="space-y-0.5">
                <span className={ui.muted}>재생 {activeScene.duration}초</span>
                <input type="range" min={1.0} max={6.0} step={0.2} value={activeScene.duration} onChange={(e) => updateActiveScene({ duration: Number(e.target.value) })} className="w-full accent-[#C47B6A]" />
              </label>
              <select value={activeScene.motion} onChange={(e) => updateActiveScene({ motion: e.target.value })} className={`h-8 px-2 rounded-lg border font-semibold outline-none ${ui.input}`}>
                {MOTION_PRESETS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
              <select value={transitionId} onChange={(e) => setTransitionId(e.target.value)} className={`h-8 px-2 rounded-lg border font-semibold outline-none ${ui.input}`}>
                {TRANSITION_PRESETS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            {activeScene.kind === 'video' && videoSrc && (
              <div className={`p-2.5 rounded-xl border grid grid-cols-2 gap-2 text-[10.5px] font-mono ${ui.panel}`}>
                <label>시작 {trimStart}초 <input type="range" min={0} max={Math.max(1, videoDuration - 1)} value={trimStart} onChange={(e) => setTrimStart(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
                <label>종료 {trimEnd}초 <input type="range" min={trimStart + 1} max={Math.max(2, videoDuration)} value={trimEnd} onChange={(e) => setTrimEnd(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-[10.5px] font-mono">
              <label>확대 {cropZoom}%<input type="range" min={70} max={180} value={cropZoom} onChange={(e) => setCropZoom(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
              <label>좌우 {cropOffsetX}%<input type="range" min={-35} max={35} value={cropOffsetX} onChange={(e) => setCropOffsetX(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
              <label>상하 {cropOffsetY}%<input type="range" min={-35} max={35} value={cropOffsetY} onChange={(e) => setCropOffsetY(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
            </div>
          </div>
        )}

        {/* 4. 릴스 BGM 오디오 믹싱 */}
        <div className={`p-3 rounded-2xl border space-y-2 ${ui.panel}`}>
          <div className="flex items-center justify-between text-[11.5px] font-bold">
            <span className="inline-flex items-center gap-1.5"><Music className="w-3.5 h-3.5 text-[#C47B6A]" /> 4. 릴스 배경음악 (영상 녹화 시 자동 믹싱)</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <button type="button" onClick={() => setBgmMode('synth')} className={`h-8 rounded-lg border font-bold cursor-pointer ${bgmMode === 'synth' ? ui.btnPri : ui.btn}`}>아틀리에 어쿠스틱</button>
            <button type="button" onClick={() => bgmInputRef.current?.click()} className={`h-8 rounded-lg border font-bold inline-flex items-center justify-center gap-1 cursor-pointer truncate px-1.5 ${bgmMode === 'file' ? ui.btnPri : ui.btn}`}><Upload className="w-3 h-3 shrink-0" /> <span className="truncate">{bgmFileName || 'MP3 올리기'}</span></button>
            <button type="button" onClick={() => setBgmMode('none')} className={`h-8 rounded-lg border font-bold cursor-pointer ${bgmMode === 'none' ? ui.btnDark : ui.btn}`}>무음</button>
          </div>
        </div>

        {/* 5. 내보내기 액션 */}
        <div className="space-y-2">
          <button type="button" disabled={isRecording} onClick={handleExportReelsVideo} className={`w-full h-10.5 rounded-xl text-[12.5px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${ui.btnPri}`}>
            <Film className="w-4 h-4" />
            <span>{isRecording ? `릴스 인코딩 중... ${recordProgress}%` : `멀티 씬 릴스 영상 저장 (${fmt.ratio} · ${totalTimelineSec}초)`}</span>
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={handleDownloadCurrentPng} className={`h-9 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
              <Download className="w-3.5 h-3.5" /> 현재 컷 PNG 저장
            </button>
            <button type="button" onClick={handleBatchDownloadCards} className={`h-9 rounded-xl text-[11.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnDark}`}>
              <Scissors className="w-3.5 h-3.5" /> 카드뉴스 {scenes.length}장 일괄저장
            </button>
          </div>
        </div>

        {/* 6. 인스타 본문 & 해시태그 */}
        <div className={`p-3 rounded-2xl border space-y-2 ${ui.panel}`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold inline-flex items-center gap-1"><Hash className="w-3.5 h-3.5 text-[#C47B6A]" /> 인스타 홍보 캡션 · 해시태그</span>
            <button type="button" onClick={copyHashtags} className={`h-7 px-2.5 rounded-lg text-[10.5px] inline-flex items-center gap-1 cursor-pointer ${ui.btnPri}`}>
              {copiedHash ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} {copiedHash ? '복사됨' : '복사'}
            </button>
          </div>
          <p className={`text-[11px] leading-relaxed whitespace-pre-line ${ui.muted}`}>{captionText}</p>
        </div>
      </aside>

      {/* 우측 7칸: 실시간 릴스 / 카드뉴스 프리뷰 스테이지 */}
      <main className={`lg:col-span-7 p-4 sm:p-6 flex flex-col items-center justify-center gap-3 overflow-hidden ${isDark ? 'bg-[#110F0E]' : 'bg-[#EFE8DF]'}`}>
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <button
            type="button"
            onClick={() => setIsPreviewPlaying((v) => !v)}
            className={`h-8 px-3.5 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${isPreviewPlaying ? 'bg-[#B26A59] text-white' : ui.btnDark}`}
          >
            {isPreviewPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPreviewPlaying ? '타임라인 정지' : '타임라인 모션 미리보기'}</span>
          </button>
          <button type="button" onClick={() => setShowSafeZone((v) => !v)} className={`h-8 px-3 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${showSafeZone ? ui.btnPri : ui.btn}`}>
            <Shield className="w-3.5 h-3.5" /> 인스타 버튼 안전영역 {showSafeZone ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="relative flex items-center justify-center max-h-[75dvh] max-w-full">
          <canvas
            ref={previewCanvasRef}
            style={{ aspectRatio: `${fmt.w} / ${fmt.h}` }}
            className="max-h-[72dvh] max-w-full rounded-2xl shadow-2xl border border-black/15 bg-white"
          />
          {showSafeZone && fmt.id === 'reels' && (
            <div className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden flex flex-col justify-between">
              <div className="h-[11%] bg-black/15 border-b border-dashed border-white/60 flex items-center justify-center text-[10px] font-mono text-white">
                상단 프로필 안전영역
              </div>
              <div className="h-[18%] bg-black/15 border-t border-dashed border-white/60 flex items-center justify-center text-[10px] font-mono text-white">
                하단 캡션 · 좋아요 버튼 안전영역
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
