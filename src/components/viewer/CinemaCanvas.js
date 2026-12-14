// src/components/viewer/CinemaCanvas.js
// CapCut / DaVinci Resolve급 WebGL2 GPU 컴포지터 · A/B 분할 색보정 비교 · 릴스 세이프존 · SMPTE 타임코드 · 키프레임 기즈모
import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { useNLEStore } from '../../store/useNLEStore';
import { TRANSITIONS, FILTERS, computeClipMotion } from '../../engine/EffectsLibrary';
import { audioDSP } from '../../engine/AudioDSP';
import { generateCSSNativeFilter } from '../../engine/ColorMatrixEngine';
import { OpenCapReelsEngine } from '../../engine/OpenCapReelsEngine';
import { evaluateClipTransform } from '../../engine/KeyframeEngine';
import { CinemaWebGLRenderer } from '../../engine/CinemaWebGLRenderer';

const getTrackZIndex = (trackId = 'V1') => {
  if (trackId.startsWith('T')) return 100 + (parseInt(trackId.slice(1), 10) || 1) * 10;
  if (trackId.startsWith('V')) return (parseInt(trackId.slice(1), 10) || 1) * 10;
  return 10;
};

const formatSMPTE = (sec = 0, fps = 30) => {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60).toString().padStart(2, '0');
  const secs = Math.floor(safe % 60).toString().padStart(2, '0');
  const frames = Math.floor((safe % 1) * fps).toString().padStart(2, '0');
  return `${mins}:${secs}:${frames}`;
};

const UNIFIED_LUT_CSS = {
  kodak_2383: 'contrast(1.16) saturate(1.18) sepia(0.14)',
  kodak_vision3: 'contrast(1.18) saturate(1.22) sepia(0.12)',
  kodak_portra: 'contrast(1.06) saturate(1.15) sepia(0.18) brightness(1.03)',
  fuji_3513: 'contrast(1.05) saturate(1.1) hue-rotate(-6deg)',
  fuji_eterna: 'contrast(0.96) saturate(1.08) hue-rotate(-4deg)',
  arri_709: 'contrast(1.12) saturate(1.08)',
  arri_alexa: 'contrast(1.12) saturate(1.08)',
  teal_orange: 'contrast(1.18) saturate(1.32) hue-rotate(-10deg)',
  bleach_bypass: 'contrast(1.42) saturate(0.62) brightness(1.04)',
  vintage_monochrome: 'grayscale(1) contrast(1.35)',
  cinema_noir: 'grayscale(1) contrast(1.38) brightness(0.94)'
};

const SLOT_LUT_CSS = {
  none: 'none',
  cinema_warm: 'contrast(1.08) saturate(1.18) sepia(0.15)',
  teal_orange: 'contrast(1.15) saturate(1.25) hue-rotate(-5deg)',
  noir_bw: 'grayscale(1) contrast(1.25)',
  vintage_fade: 'contrast(0.92) brightness(1.05) sepia(0.25)',
  vivid_pop: 'contrast(1.12) saturate(1.45)'
};

function computeGridSeqOrder(totalCells, rows, cols, pattern = 'cascade_lr') {
  const indices = Array.from({ length: totalCells }, (_, i) => i);
  if (pattern === 'cascade_lr') return indices;
  if (pattern === 'wave') {
    return [...indices].sort((a, b) => ((Math.floor(a / cols) + (a % cols)) - (Math.floor(b / cols) + (b % cols))));
  }
  if (pattern === 'spiral_in') {
    const cx = (cols - 1) / 2;
    const cy = (rows - 1) / 2;
    return [...indices].sort((a, b) => Math.hypot((b % cols) - cx, Math.floor(b / cols) - cy) - Math.hypot((a % cols) - cx, Math.floor(a / cols) - cy));
  }
  if (pattern === 'center_out') {
    const cx = (cols - 1) / 2;
    const cy = (rows - 1) / 2;
    return [...indices].sort((a, b) => Math.hypot((a % cols) - cx, Math.floor(a / cols) - cy) - Math.hypot((b % cols) - cx, Math.floor(b / cols) - cy));
  }
  if (pattern === 'random') {
    return [...indices].sort((a, b) => ((a * 7 + 3) % 13) - ((b * 7 + 3) % 13));
  }
  return indices;
}

// 다빈치 부록 3 텍스트 임팩트 이펙트 실시간 연산 (타이핑 Crop Right · 오버슈트 팝인 · 네온 깜빡임 · 라이즈인 Crop Bottom)
function computeDaVinciTextMotion(clip, playhead) {
  const anim = clip.animation || 'none';
  const animOut = clip.animationOut || 'none';
  const start = clip.start || 0;
  const dur = Math.max(0.2, clip.duration || 3.0);
  const inDur = Math.max(0.15, Math.min(dur * 0.85, clip.animationDuration ?? 0.45));
  const localT = Math.max(0, playhead - start);
  const timeLeft = Math.max(0, start + dur - playhead);
  const p = Math.min(1, localT / inDur);
  const easeOut = 1 - Math.pow(1 - p, 3);

  let opacity = 1;
  let transform = '';
  let clipPath = undefined;
  let filter = undefined;

  if (anim === 'typewriter') {
    const typeDur = Math.max(0.35, Math.min(dur * 0.7, clip.animationDuration ?? 0.9));
    const tp = Math.min(1, localT / typeDur);
    clipPath = `inset(0 ${((1 - tp) * 100).toFixed(1)}% 0 0)`;
  } else if (anim === 'popSpring' || anim === 'popIn') {
    // 0% -> 118% 오버슈트 -> 100% 탄성 안착
    let s = 1;
    if (p < 0.68) {
      const sp = p / 0.68;
      s = (1 - Math.pow(1 - sp, 3)) * 1.18;
    } else if (p < 1) {
      const sp = (p - 0.68) / 0.32;
      s = 1.18 - 0.18 * sp;
    }
    opacity = Math.min(1, p * 4);
    transform = `scale(${s.toFixed(3)})`;
  } else if (anim === 'neonFlicker') {
    // Hold 계단식 불규칙 네온 깜빡임
    const flickerDur = Math.max(0.4, Math.min(dur * 0.6, clip.animationDuration ?? 0.55));
    if (localT < flickerDur) {
      const fp = localT / flickerDur;
      if (fp < 0.14) opacity = 0.05;
      else if (fp < 0.28) opacity = 1;
      else if (fp < 0.40) opacity = 0.18;
      else if (fp < 0.56) opacity = 1;
      else if (fp < 0.66) opacity = 0.0;
      else if (fp < 0.80) opacity = 0.85;
      else opacity = 1;
    }
  } else if (anim === 'softRise') {
    // Crop Bottom 100% -> 0% 부드러운 차오름 (아웃트로용)
    const riseDur = Math.max(0.4, Math.min(dur * 0.65, clip.animationDuration ?? 0.75));
    const rp = Math.min(1, localT / riseDur);
    const re = 1 - Math.pow(1 - rp, 3);
    clipPath = `inset(0 0 ${((1 - re) * 100).toFixed(1)}% 0)`;
    transform = `translateY(${((1 - re) * 18).toFixed(1)}px)`;
    opacity = Math.min(1, re * 1.25);
  } else if (anim === 'blurReveal') {
    opacity = easeOut;
    filter = `blur(${((1 - easeOut) * 10).toFixed(1)}px)`;
  } else if (anim === 'slideUp') {
    opacity = easeOut;
    transform = `translateY(${((1 - easeOut) * 28).toFixed(1)}px)`;
  } else if (anim === 'fade') {
    opacity = easeOut;
  }

  // 아웃 애니메이션 (마지막 0.28초)
  const outDur = 0.28;
  if (animOut !== 'none' && timeLeft < outDur && dur > outDur * 2) {
    const op = Math.max(0, timeLeft / outDur);
    opacity *= op;
    if (animOut === 'slideDown') {
      transform = `${transform} translateY(${((1 - op) * 20).toFixed(1)}px)`.trim();
    }
  }

  return { opacity, transform, clipPath, filter };
}

// =====================================================================
// WebGL2 GPU 실시간 셰이더 캔버스 레이어 (CORS/미지원 시 자동 DOM 폴백)
// =====================================================================
function WebGLShaderSurface({ mediaEl, clip, playhead, isActive, onFallback }) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new CinemaWebGLRenderer(canvas);
    if (!renderer.ready) {
      onFallback?.();
      return;
    }
    rendererRef.current = renderer;
    return () => {
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [onFallback]);

  useEffect(() => {
    if (!isActive || !rendererRef.current || !mediaEl) return;
    let rafId = 0;

    const drawLoop = () => {
      const el = mediaEl;
      const isReady = el && (
        (el.tagName === 'VIDEO' && el.readyState >= 2 && el.videoWidth > 0) ||
        (el.tagName === 'IMG' && el.complete && el.naturalWidth > 0)
      );
      if (isReady && rendererRef.current?.ready) {
        try {
          rendererRef.current.renderFrame(el, clip, playhead);
        } catch (_) {
          // CORS tainted texture 시 안전하게 DOM 렌더러로 폴백
          onFallback?.();
          return;
        }
      }
      if (el?.tagName === 'VIDEO' && !el.paused) {
        rafId = requestAnimationFrame(drawLoop);
      }
    };

    drawLoop();
    return () => { if (rafId) cancelAnimationFrame(rafId); };
  }, [mediaEl, clip, playhead, isActive, onFallback]);

  return (
    <canvas
      ref={canvasRef}
      width={540}
      height={960}
      className="w-full h-full object-cover pointer-events-none select-none"
    />
  );
}

export default function CinemaCanvas() {
  const {
    entities, mediaPool, playhead, isPlaying, playbackRate = 1.0,
    setIsPlaying, setPlayhead, projectDuration = 10,
    selectedClipId, selectClip, updateClip, setKeyframe, toggleKeyframeAtPlayhead
  } = useNLEStore();

  const mediaRefs = useRef({});
  const audioRefs = useRef({});
  const requestRef = useRef();
  const playStartTimeRef = useRef(0);
  const playheadStartRef = useRef(0);
  const viewportRef = useRef(null);
  const lastTapRef = useRef(0);

  const [gizmoAction, setGizmoAction] = useState(null);
  const [snapGuideX, setSnapGuideX] = useState(false);
  const [snapGuideY, setSnapGuideY] = useState(false);
  const [grainSeed, setGrainSeed] = useState(1);

  // Pro Viewer HUD 토글 (WebGL2 GPU 가속 · A/B 분할 비교 · 릴스 세이프존)
  const [gpuEnabled, setGpuEnabled] = useState(true);
  const [gpuFailedIds, setGpuFailedIds] = useState({});
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [abCompare, setAbCompare] = useState(false);
  const [abSplitPct, setAbSplitPct] = useState(50);

  const resolveClipUrl = useCallback((clip) => {
    if (clip?.url) return clip.url;
    if (clip?.mediaId) {
      const foundInPool = mediaPool?.find((m) => m.id === clip.mediaId);
      if (foundInPool?.url) return foundInPool.url;
      const foundInEntities = entities?.media?.[clip.mediaId];
      if (foundInEntities?.url) return foundInEntities.url;
    }
    return clip?.url || '';
  }, [mediaPool, entities]);

  const animate = useCallback((now) => {
    const state = useNLEStore.getState();
    if (!state.isPlaying) return;

    const rate = state.playbackRate || 1.0;
    const elapsedSec = ((now - playStartTimeRef.current) / 1000) * rate;
    const targetPlayhead = playheadStartRef.current + elapsedSec;
    const maxDur = Math.max(1, state.projectDuration || 10);

    if (targetPlayhead >= maxDur || targetPlayhead < 0) {
      setIsPlaying(false);
      setPlayhead(0);
      return;
    }

    setPlayhead(Number(targetPlayhead.toFixed(3)));
    if (Math.random() > 0.65) setGrainSeed(Math.floor(Math.random() * 100));
    requestRef.current = requestAnimationFrame(animate);
  }, [setPlayhead, setIsPlaying]);

  useEffect(() => {
    if (isPlaying) {
      const storeState = useNLEStore.getState();
      const maxDur = Math.max(1, storeState.projectDuration || 10);
      if (storeState.playhead >= maxDur - 0.05 && (storeState.playbackRate || 1) > 0) {
        setPlayhead(0);
        playheadStartRef.current = 0;
      } else {
        playheadStartRef.current = storeState.playhead;
      }
      playStartTimeRef.current = performance.now();
      requestRef.current = requestAnimationFrame(animate);
    } else if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [isPlaying, playbackRate, animate, setPlayhead]);

  const allVisualClips = useMemo(() => {
    if (!entities?.tracks || !entities?.clips) return [];
    return Object.values(entities.tracks).flatMap((track) => {
      if (!track?.clipIds || track.hidden) return [];
      return track.clipIds
        .map((id) => entities.clips[id])
        .filter((clip) => clip && ['video', 'image', 'text', 'adjustment'].includes(clip.type));
    });
  }, [entities]);

  const allAudioClips = useMemo(() => {
    if (!entities?.tracks || !entities?.clips) return [];
    return Object.values(entities.tracks).flatMap((track) => {
      if (!track?.clipIds) return [];
      return track.clipIds
        .map((id) => entities.clips[id])
        .filter((clip) => clip && clip.type === 'audio')
        .map((clip) => ({ ...clip, _trackMuted: Boolean(track.muted) }));
    });
  }, [entities]);

  const activeClips = useMemo(() => {
    return allVisualClips.filter((clip) => {
      const start = clip.start || 0;
      const duration = clip.duration || 3.5;
      return playhead >= start - 0.001 && playhead < start + duration;
    });
  }, [allVisualClips, playhead]);

  const hasPunchZoomClip = useMemo(() => activeClips.some((c) => Boolean(c.dynamicPunchZoom)), [activeClips]);
  const punchZoom = useMemo(() => {
    if (!hasPunchZoomClip) return { scale: 1.0, offsetX: 0, offsetY: 0 };
    return OpenCapReelsEngine.calculateDynamicPunchZoom(playhead, projectDuration);
  }, [hasPunchZoomClip, playhead, projectDuration]);

  // AudioDSP 오디오 동기화
  useEffect(() => {
    allAudioClips.forEach((clip) => {
      const aRef = audioRefs.current[clip.id];
      if (!aRef) return;
      if (typeof audioDSP?.connectMedia === 'function') audioDSP.connectMedia(aRef, clip.trackId || 'A1');

      const start = clip.start || 0;
      const duration = clip.duration || 3.5;
      const inPoint = clip.inPoint || clip.mediaOffset || 0;
      const isActive = playhead >= start && playhead < start + duration;
      const timeFromStart = playhead - start;
      const effectiveSpeed = Math.abs((clip.speed || 1.0) * (playbackRate || 1.0));

      if (isActive && !clip._trackMuted) {
        const targetTime = Math.max(0, inPoint + timeFromStart * (clip.speed || 1.0));
        aRef.playbackRate = Math.max(0.25, Math.min(4.0, effectiveSpeed));
        aRef.volume = Math.max(0, Math.min(1, (clip.volume ?? 100) / 100));
        aRef.muted = false;

        if (isPlaying && playbackRate > 0) {
          if (aRef.paused) aRef.play().catch(() => {});
          if (Math.abs(aRef.currentTime - targetTime) > 0.12) aRef.currentTime = targetTime;
        } else {
          if (!aRef.paused) aRef.pause();
          if (Math.abs(aRef.currentTime - targetTime) > 0.04) aRef.currentTime = targetTime;
        }
      } else {
        aRef.muted = true;
        if (!aRef.paused) aRef.pause();
      }
    });
  }, [allAudioClips, playhead, isPlaying, playbackRate]);

  const selectedClip = selectedClipId ? entities?.clips?.[selectedClipId] : null;
  const isSelectedClipActive = activeClips.some((c) => c.id === selectedClipId);

  const selectedEvaluatedTf = useMemo(() => {
    if (!selectedClip) return null;
    const tf = evaluateClipTransform(selectedClip, playhead);
    if (selectedClip.type === 'text' && selectedClip.style) {
      return {
        ...tf,
        x: selectedClip.transform?.x ?? selectedClip.style.positionX ?? tf.x,
        y: selectedClip.transform?.y ?? selectedClip.style.positionY ?? tf.y,
        scale: selectedClip.transform?.scale ?? selectedClip.style.scale ?? tf.scale,
        rotate: selectedClip.transform?.rotate ?? selectedClip.style.rotation ?? tf.rotate
      };
    }
    return tf;
  }, [selectedClip, playhead]);

  const hasKeyframeHere = useMemo(() => {
    if (!selectedClip?.keyframes) return false;
    const localTime = Math.max(0, playhead - (selectedClip.start || 0));
    return Object.values(selectedClip.keyframes).some((arr) =>
      Array.isArray(arr) && arr.some((k) => Math.abs(k.time - localTime) < 0.06)
    );
  }, [selectedClip, playhead]);

  const startGizmoAction = (e, mode, handleType = null) => {
    e.stopPropagation();
    if (!selectedClip || !viewportRef.current || !selectedEvaluatedTf) return;

    const vpRect = viewportRef.current.getBoundingClientRect();
    const centerX = vpRect.left + vpRect.width / 2 + selectedEvaluatedTf.x;
    const centerY = vpRect.top + vpRect.height / 2 + selectedEvaluatedTf.y;
    const initialAngleDeg = (Math.atan2(e.clientY - centerY, e.clientX - centerX) * 180) / Math.PI;

    setGizmoAction({
      mode, handleType, startX: e.clientX, startY: e.clientY, centerX, centerY, initialAngleDeg,
      initialX: selectedEvaluatedTf.x, initialY: selectedEvaluatedTf.y,
      initialScale: selectedEvaluatedTf.scale, initialRotate: selectedEvaluatedTf.rotate
    });
  };

  useEffect(() => {
    if (!gizmoAction || !selectedClipId || !selectedClip) return;

    const handlePointerMove = (e) => {
      const deltaX = e.clientX - gizmoAction.startX;
      const deltaY = e.clientY - gizmoAction.startY;
      const currentTf = selectedClip.transform || { x: 0, y: 0, scale: 100, rotate: 0 };
      const localTime = Math.max(0, playhead - (selectedClip.start || 0));
      const kf = selectedClip.keyframes || {};

      if (gizmoAction.mode === 'move') {
        let nextX = Math.round(gizmoAction.initialX + deltaX);
        let nextY = Math.round(gizmoAction.initialY + deltaY);
        const isSnappedX = Math.abs(nextX) < 7;
        const isSnappedY = Math.abs(nextY) < 7;
        if (isSnappedX) nextX = 0;
        if (isSnappedY) nextY = 0;
        setSnapGuideX(isSnappedX);
        setSnapGuideY(isSnappedY);

        if (kf.x?.length > 0) setKeyframe(selectedClipId, 'x', localTime, nextX);
        if (kf.y?.length > 0) setKeyframe(selectedClipId, 'y', localTime, nextY);

        const patch = { positionX: nextX, positionY: nextY, transform: { ...currentTf, x: nextX, y: nextY } };
        if (selectedClip.type === 'text') patch.style = { ...(selectedClip.style || {}), positionX: nextX, positionY: nextY };
        updateClip(selectedClipId, patch);
      } else if (gizmoAction.mode === 'scale') {
        const nextScale = Math.max(10, Math.min(400, Math.round(gizmoAction.initialScale * (1 + (deltaX - deltaY) / 160))));
        if (kf.scale?.length > 0) setKeyframe(selectedClipId, 'scale', localTime, nextScale);

        const patch = { scale: nextScale, transform: { ...currentTf, scale: nextScale } };
        if (selectedClip.type === 'text') patch.style = { ...(selectedClip.style || {}), scale: nextScale };
        updateClip(selectedClipId, patch);
      } else if (gizmoAction.mode === 'rotate') {
        const currentAngleDeg = (Math.atan2(e.clientY - gizmoAction.centerY, e.clientX - gizmoAction.centerX) * 180) / Math.PI;
        let nextRotate = Math.round((gizmoAction.initialRotate + (currentAngleDeg - gizmoAction.initialAngleDeg)) % 360);
        if (Math.abs(nextRotate) < 4 || Math.abs(nextRotate - 360) < 4) nextRotate = 0;
        else if (Math.abs(nextRotate - 90) < 4) nextRotate = 90;
        else if (Math.abs(nextRotate - 180) < 4) nextRotate = 180;
        else if (Math.abs(nextRotate - 270) < 4) nextRotate = 270;

        if (kf.rotate?.length > 0) setKeyframe(selectedClipId, 'rotate', localTime, nextRotate);

        const patch = { rotation: nextRotate, transform: { ...currentTf, rotate: nextRotate } };
        if (selectedClip.type === 'text') patch.style = { ...(selectedClip.style || {}), rotation: nextRotate };
        updateClip(selectedClipId, patch);
      }
    };

    const handlePointerUp = () => {
      setGizmoAction(null);
      setSnapGuideX(false);
      setSnapGuideY(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [gizmoAction, selectedClipId, selectedClip, playhead, updateClip, setKeyframe]);

  const isVideoSource = useCallback((clip, url) => {
    if (clip?.type === 'video') return true;
    if (clip?.type === 'image') return false;
    const name = clip?.name || '';
    if (/\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(name)) return true;
    if (url && (url.startsWith('data:video') || /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(url))) return true;
    return false;
  }, []);

  const markGpuFallback = useCallback((clipId) => {
    setGpuFailedIds((prev) => (prev[clipId] ? prev : { ...prev, [clipId]: true }));
  }, []);

  const renderMediaElement = useCallback((clip, sourceUrl, extraClass = '', isActive = false, useWebGL = false) => {
    const grid = clip.gridConfig || { mode: 'single' };
    const resolvedUrl = resolveClipUrl(clip) || sourceUrl;
    const isVideo = isVideoSource(clip, resolvedUrl);

    const isFreeformGrid = grid.mode === 'freeform' && Array.isArray(grid.freeformSlots) && grid.freeformSlots.length > 0;
    if (isFreeformGrid || (grid.mode === 'matrix' && ((grid.rows || 1) > 1 || (grid.cols || 1) > 1))) {
      const rows = grid.rows || 2;
      const cols = grid.cols || 2;
      const isAsym = ['1top_2bot', '2top_1bot', 'center_hero_5'].includes(grid.topologyPreset);
      const totalSlots = isFreeformGrid
        ? grid.freeformSlots.length
        : grid.topologyPreset === 'center_hero_5' ? 5 : isAsym ? 3 : rows * cols;
      const cellMedia = grid.cellMedia || {};
      const cellTransforms = grid.cellTransforms || {};

      const localT = Math.max(0, playhead - (clip.start || 0));
      const clipDur = Math.max(0.5, clip.duration || 3.5);
      const seqOrder = computeGridSeqOrder(totalSlots, rows, cols, grid.sequencePattern || 'cascade_lr');
      const pushScale = grid.globalPushIn
        ? 1 + ((grid.globalPushSpeed || 4) / 100) * Math.min(1, localT / clipDur)
        : 1;

      return (
        <div
          className={`w-full h-full overflow-hidden ${isFreeformGrid ? 'relative' : 'grid'}`}
          style={isFreeformGrid ? {
            backgroundColor: grid.canvasBgColor || '#050507',
            transform: pushScale !== 1 ? `scale(${pushScale.toFixed(4)})` : undefined
          } : {
            backgroundColor: grid.canvasBgColor || '#050507',
            padding: `${grid.outerMargin ?? 6}px`,
            gap: `${grid.gap ?? 4}px`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            transform: pushScale !== 1 ? `scale(${pushScale.toFixed(4)})` : undefined
          }}
        >
          {Array.from({ length: totalSlots }).map((_, idx) => {
            const u = cellMedia[idx] || resolvedUrl;
            const ct = cellTransforms[idx] || {};
            const ffRect = isFreeformGrid ? grid.freeformSlots[idx] : null;
            const spanStyle = isFreeformGrid
              ? {
                  position: 'absolute',
                  left: `${ffRect.leftPct}%`,
                  top: `${ffRect.topPct}%`,
                  width: `${ffRect.widthPct}%`,
                  height: `${ffRect.heightPct}%`,
                  zIndex: ffRect.zIndex || idx + 1
                }
              : {
                  ...(ct.colSpan > 1
                    ? { gridColumn: `span ${ct.colSpan} / span ${ct.colSpan}` }
                    : ((grid.topologyPreset === '1top_2bot' && idx === 0) ||
                       (grid.topologyPreset === '2top_1bot' && idx === 2) ||
                       (grid.topologyPreset === 'center_hero_5' && idx === 0))
                      ? { gridColumn: 'span 2 / span 2' }
                      : {}),
                  ...(ct.rowSpan > 1 ? { gridRow: `span ${ct.rowSpan} / span ${ct.rowSpan}` } : {})
                };

            // 순차 점등 시퀀서 실시간 연산 (GridSettings.js 완벽 연동)
            let cellOpacity = (ct.opacity ?? 100) / 100;
            let cellMotionTransform = '';
            let cellClipPath = undefined;
            let cellFlashFilter = '';

            if (grid.sequentialPlay) {
              const seqRank = Math.max(0, seqOrder.indexOf(idx));
              const startDelay = seqRank * (grid.staggerDelay ?? 0.18);
              const mDur = Math.max(0.1, grid.motionDuration ?? 0.45);
              const rawP = (localT - startDelay) / mDur;
              const p = Math.max(0, Math.min(1, rawP));
              const easeOut = 1 - Math.pow(1 - p, 3);
              const fxMode = grid.entranceFx || 'punch_in';

              if (rawP <= 0) {
                cellOpacity = grid.dimInactiveSlots ? 0.12 : 0;
                if (fxMode === 'punch_in') cellMotionTransform = 'scale(0.72)';
                else if (fxMode === 'slide_up') cellMotionTransform = 'translateY(30px)';
                else if (fxMode === 'anamorphic_wipe') cellClipPath = 'inset(0 50% 0 50%)';
              } else if (p < 1) {
                if (fxMode === 'punch_in') {
                  const s = p < 0.7 ? 0.72 + (p / 0.7) * 0.36 : 1.08 - ((p - 0.7) / 0.3) * 0.08;
                  cellMotionTransform = `scale(${s.toFixed(3)})`;
                  cellOpacity *= Math.min(1, p * 2.4);
                } else if (fxMode === 'film_flash') {
                  cellOpacity *= easeOut;
                  cellFlashFilter = `brightness(${(1 + Math.sin(p * Math.PI) * 1.4).toFixed(2)})`;
                } else if (fxMode === 'slide_up') {
                  cellMotionTransform = `translateY(${((1 - easeOut) * 30).toFixed(1)}px)`;
                  cellOpacity *= easeOut;
                } else if (fxMode === 'anamorphic_wipe') {
                  const insetX = ((1 - easeOut) * 50).toFixed(1);
                  cellClipPath = `inset(0 ${insetX}% 0 ${insetX}%)`;
                } else if (fxMode === 'dissolve') {
                  cellOpacity *= easeOut;
                }
              }
            }

            const slotLutFilter = SLOT_LUT_CSS[ct.lut || 'none'] || 'none';
            const mergedFilter = `${slotLutFilter !== 'none' ? slotLutFilter : ''} ${cellFlashFilter}`.trim() || undefined;
            const fitClass = ct.fit === 'contain' ? 'object-contain' : ct.fit === 'fill' ? 'object-fill' : 'object-cover';
            const innerTf = `translate(${ct.x || 0}px, ${ct.y || 0}px) scale(${(ct.scale || 100) / 100}) rotate(${ct.rotate || 0}deg) scaleX(${ct.flipX ? -1 : 1})`;

            return (
              <div
                key={idx}
                style={{
                  ...spanStyle,
                  borderRadius: `${grid.cellRadius ?? 6}px`,
                  border: `${grid.borderWidth ?? 1}px solid ${grid.borderColor || '#27272A'}`,
                  opacity: cellOpacity,
                  transform: `${cellMotionTransform} ${ffRect?.tilt ? `rotate(${ffRect.tilt}deg)` : ''}`.trim() || undefined,
                  clipPath: cellClipPath
                }}
                className="relative overflow-hidden bg-black"
              >
                {isVideoSource(clip, u) ? (
                  <video src={u} className={`w-full h-full ${fitClass}`} style={{ transform: innerTf, filter: mergedFilter }} autoPlay loop muted={idx !== (grid.masterAudioSlot ?? 0)} playsInline />
                ) : (
                  <img src={u} alt="" className={`w-full h-full ${fitClass}`} style={{ transform: innerTf, filter: mergedFilter }} />
                )}
                {ct.label && cellOpacity > 0.2 && (
                  <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[8.5px] font-mono font-bold text-white/90 pointer-events-none">
                    {ct.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    const mediaNode = isVideo ? (
      <video
        ref={(el) => {
          if (el && resolvedUrl) {
            mediaRefs.current[clip.id] = el;
            if (typeof audioDSP?.connectMedia === 'function') audioDSP.connectMedia(el, clip.trackId || 'V1');
          }
        }}
        src={resolvedUrl}
        crossOrigin="anonymous"
        className={`w-full h-full pointer-events-none select-none object-cover ${extraClass} ${useWebGL ? 'opacity-0 absolute inset-0' : ''}`}
        playsInline
        muted={Boolean(entities?.tracks?.[clip.trackId]?.muted) || (clip.volume ?? 100) === 0}
        loop
        preload="auto"
      />
    ) : (
      <img
        ref={(el) => { if (el) mediaRefs.current[clip.id] = el; }}
        src={resolvedUrl}
        crossOrigin="anonymous"
        className={`w-full h-full pointer-events-none select-none object-cover ${extraClass} ${useWebGL ? 'opacity-0 absolute inset-0' : ''}`}
        alt={clip.name || ''}
        loading="eager"
        decoding="async"
      />
    );

    if (!useWebGL) return mediaNode;

    return (
      <div className="relative w-full h-full">
        {mediaNode}
        {/* A/B 분할 비교 시 좌측은 원본(Bypass), 우측은 GPU 그레이딩 */}
        {abCompare ? (
          <>
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - abSplitPct}% 0 0)` }}>
              <WebGLShaderSurface
                mediaEl={mediaRefs.current[clip.id]}
                clip={{ ...clip, colorBypass: true, filmic: { stock: 'none', halationStrength: 0, grainAmount: 0 }, optics: {} }}
                playhead={playhead}
                isActive={isActive}
                onFallback={() => markGpuFallback(clip.id)}
              />
            </div>
            <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${abSplitPct}%)` }}>
              <WebGLShaderSurface
                mediaEl={mediaRefs.current[clip.id]}
                clip={clip}
                playhead={playhead}
                isActive={isActive}
                onFallback={() => markGpuFallback(clip.id)}
              />
            </div>
          </>
        ) : (
          <WebGLShaderSurface
            mediaEl={mediaRefs.current[clip.id]}
            clip={clip}
            playhead={playhead}
            isActive={isActive}
            onFallback={() => markGpuFallback(clip.id)}
          />
        )}
      </div>
    );
  }, [resolveClipUrl, isVideoSource, entities?.tracks, abCompare, abSplitPct, playhead, markGpuFallback]);

  const renderTextClip = (clip) => {
    const style = clip.style || {};
    const fontSize = style.fontSize || 22;
    const color = style.color || '#FFFFFF';
    const fontFamily = style.fontFamily || 'MaruBuri, sans-serif';
    const fontWeight = style.fontWeight || '800';
    const letterSpacing = style.tracking ? `${style.tracking}px` : undefined;
    const lineHeight = style.lineHeight || 1.35;
    const textAlign = style.align || 'center';
    const strokeCss = style.strokeWidth > 0 ? `${style.strokeWidth}px ${style.strokeColor || '#000000'}` : undefined;
    const shadowCss = style.shadowBlur > 0 || style.shadowOffsetY
      ? `${style.shadowOffsetX || 0}px ${style.shadowOffsetY || 2}px ${style.shadowBlur || 6}px ${style.shadowColor || 'rgba(0,0,0,0.85)'}`
      : '0 2px 4px rgba(0,0,0,0.85)';

    const isBadgePreset = style.preset === 'sermon-badge';
    const isEditorialSplit = style.preset === 'editorial-split';
    const isMagazineSerif = style.preset === 'magazine-serif';
    const isHeroTitle = clip.trackId === 'T2';
    const isHormozi = style.preset === 'hormozi';
    const dvMotion = computeDaVinciTextMotion(clip, playhead);
    const wrapMotion = (node) => (
      <div
        className="w-full flex items-center justify-center pointer-events-none select-none"
        style={{
          opacity: dvMotion.opacity,
          transform: dvMotion.transform || undefined,
          clipPath: dvMotion.clipPath,
          filter: dvMotion.filter
        }}
      >
        {node}
      </div>
    );

    // 다빈치 부록 2: 매거진 세리프 타이틀 카드 (Playfair / MaruBuri + 코너 라벨 + 넓은 자간)
    if (isMagazineSerif) {
      return wrapMotion(
        <div className="w-[92%] max-w-[340px] flex flex-col items-center justify-center text-center px-3 py-4 pointer-events-none select-none">
          <div className="w-full flex items-center justify-between text-[8.5px] font-mono tracking-[0.26em] text-white/80 uppercase mb-5">
            <span>{style.topLeftLabel || 'GIMPO · KOREA'}</span>
            <span>{style.topRightLabel || 'HAESUNG'}</span>
          </div>
          <div className="w-12 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent mb-3" />
          <h2
            style={{
              fontFamily: style.fontFamily || "'Playfair Display', 'MaruBuri', serif",
              fontSize: `${Math.min(34, Math.max(24, fontSize))}px`,
              letterSpacing: '0.06em',
              lineHeight: 1.18,
              fontWeight: 800,
              color: color || '#FFFDF8',
              textShadow: '0 4px 20px rgba(0,0,0,0.85)'
            }}
            className="break-keep"
          >
            {clip.content || 'THE GRACE'}
          </h2>
          {style.badgeText && (
            <span className="mt-2.5 text-[10px] font-mono tracking-[0.36em] text-amber-200/95 uppercase font-bold drop-shadow">
              {style.badgeText}
            </span>
          )}
          <div className="w-12 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent mt-3.5" />
          {style.bottomCaption && (
            <p className="mt-3 text-[11px] italic text-white/85 break-keep leading-relaxed drop-shadow">
              {style.bottomCaption}
            </p>
          )}
        </div>
      );
    }

    // DaVinci Resolve Write-On 대형 에디토리얼 타이틀 (IMG_4605 스타일)
    if (isEditorialSplit) {
      const clipProg = Math.max(0, Math.min(1, (playhead - (clip.start || 0)) / Math.max(0.4, (clip.duration || 2.0) * 0.65)));
      const fullText = String(clip.content || 'THE MOMENT');
      const visibleChars = Math.max(1, Math.ceil(fullText.length * clipProg));
      return (
        <div className="w-[94%] flex flex-col items-center justify-center text-center px-2 pointer-events-none select-none">
          {style.badgeText && (
            <span className="text-[9.5px] font-mono tracking-[0.28em] text-white/85 uppercase font-bold mb-1.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {style.badgeText}
            </span>
          )}
          <h2
            style={{
              fontFamily,
              fontSize: `${Math.min(34, Math.max(24, fontSize))}px`,
              letterSpacing: '0.04em',
              lineHeight: 1.08,
              fontWeight: 900,
              color: color || '#FACC15',
              textShadow: '0 4px 20px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.95)'
            }}
            className="break-keep font-black uppercase"
          >
            {fullText.slice(0, visibleChars)}
          </h2>
        </div>
      );
    }

    if (isHeroTitle) {
      return wrapMotion(
        <div className="flex flex-col items-center justify-center text-center px-4 pointer-events-none select-none max-w-[90%]">
          <span className="text-[9.5px] font-mono tracking-[0.25em] text-[#00E5FF] uppercase font-bold mb-1 opacity-90 drop-shadow">
            {style.badgeText || 'PROLOGUE'}
          </span>
          <h2 style={{ fontFamily, fontSize: `${Math.min(26, fontSize)}px`, letterSpacing: '0.06em', lineHeight: 1.25, fontWeight: 900, color, textShadow: '0 2px 14px rgba(0,0,0,0.9), 0 0 25px rgba(0,229,255,0.45)' }} className="break-keep font-black">
            {clip.content || 'THE MOMENT'}
          </h2>
          <div className="w-10 h-[2px] bg-gradient-to-r from-transparent via-[#00E5FF] to-transparent mt-2 opacity-90 rounded-full" />
        </div>
      );
    }

    const tokens = clip._wordTokens || (clip.content ? OpenCapReelsEngine.generateWordTokensFromSentence(clip.content, clip.start || 0, clip.duration || 3.5) : []);

    // CapCut 스타일 자동 윈도우 페이지네이션: 아무리 긴 텍스트가 들어와도 한 화면에 최대 7단어(2줄 이내)만 표시하여 영상 가림 원천 방지
    const WINDOW_SIZE = 7;
    const activeTokenIdx = Math.max(0, tokens.findIndex((tok) => playhead >= tok.start && playhead < tok.end));
    const pageIdx = Math.floor(activeTokenIdx / WINDOW_SIZE);
    const visibleTokens = tokens.length > WINDOW_SIZE
      ? tokens.slice(pageIdx * WINDOW_SIZE, (pageIdx + 1) * WINDOW_SIZE)
      : tokens;

    if (isBadgePreset) {
      return wrapMotion(
        <div className="relative w-[88%] max-w-[330px] px-4 py-2.5 rounded-2xl pointer-events-none select-none shadow-2xl" style={{ background: 'linear-gradient(180deg, rgba(8,12,18,0.72) 0%, rgba(4,6,10,0.86) 100%)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.14)' }}>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#00E5FF]/15 border border-[#00E5FF]/30 mb-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
            <span className="text-[#00E5FF] font-black text-[9px] tracking-widest font-mono">{style.badgeText || '말씀'}</span>
          </div>
          <p style={{ fontFamily, fontSize: `${Math.min(18, fontSize)}px`, lineHeight: 1.38, fontWeight: 700 }} className="break-keep text-left flex flex-wrap gap-x-1.5 gap-y-0.5">
            {visibleTokens.map((tok, tIdx) => {
              const isActive = playhead >= tok.start && playhead < tok.end;
              return (
                <span key={tok.id || tIdx} className={`transition-all duration-100 inline-block ${isActive ? 'text-[#00E5FF] scale-105 font-black drop-shadow-[0_0_10px_rgba(0,229,255,0.8)]' : 'text-white/85'}`}>
                  {tok.word}
                </span>
              );
            })}
          </p>
        </div>
      );
    }

    if (isHormozi) {
      return wrapMotion(
        <div className="px-4 py-1.5 text-center pointer-events-none select-none max-w-[90%] flex flex-wrap justify-center gap-x-2 gap-y-0.5">
          {visibleTokens.map((tok, tIdx) => {
            const isActive = playhead >= tok.start && playhead < tok.end;
            return (
              <span
                key={tok.id || tIdx}
                style={{
                  fontFamily, fontSize: `${Math.min(26, fontSize) * (isActive ? 1.18 : 1.0)}px`, fontWeight: 900,
                  color: isActive ? '#FFE600' : '#FFFFFF', WebkitTextStroke: '2px #000000',
                  textShadow: isActive ? '0 0 18px rgba(255,230,0,0.85), 0 3px 6px rgba(0,0,0,0.9)' : '0 2px 5px rgba(0,0,0,0.85)'
                }}
                className={`transition-all duration-100 inline-block ${isActive ? 'scale-110 z-20' : 'scale-100 z-10'}`}
              >
                {tok.word}
              </span>
            );
          })}
        </div>
      );
    }

    return wrapMotion(
      <div
        className="pointer-events-none select-none max-w-[90%]"
        style={{
          backgroundColor: style.backgroundColor && style.backgroundColor !== 'transparent' ? style.backgroundColor : 'transparent',
          padding: style.backgroundColor && style.backgroundColor !== 'transparent' ? `${style.boxPaddingY || 6}px ${style.boxPaddingX || 12}px` : '4px 12px',
          borderRadius: `${style.boxRadius || 8}px`,
          textAlign
        }}
      >
        <span
          className="whitespace-pre-wrap break-keep"
          style={{ fontFamily, fontSize: `${fontSize}px`, fontWeight, color, letterSpacing, lineHeight, WebkitTextStroke: strokeCss, textShadow: shadowCss }}
        >
          {clip.content || '자막'}
        </span>
      </div>
    );
  };

  const handleViewportDoubleTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) setPlayhead(0);
    lastTapRef.current = now;
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-1.5 sm:p-2 select-none overflow-hidden gap-1.5" onClick={() => selectClip(null)}>
      <div className="hidden">
        {allAudioClips.map((clip) => (
          <audio key={clip.id} ref={(el) => { if (el) audioRefs.current[clip.id] = el; }} src={resolveClipUrl(clip)} preload="auto" />
        ))}
      </div>

      {/* 상단 프로 뷰어 HUD 바 (WebGL2 GPU · A/B 비교 · 릴스 세이프존 · 키프레임) */}
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[460px] flex items-center justify-between gap-1.5 px-2 py-1 rounded-xl bg-[#101218]/90 border border-white/10 text-[10px] font-mono shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setGpuEnabled((v) => !v)}
            className={`px-2 py-0.5 rounded font-bold border cursor-pointer ${gpuEnabled ? 'bg-amber-500/20 border-amber-500/60 text-amber-300' : 'bg-white/5 border-white/10 text-zinc-400'}`}
            title="WebGL2 GPU 셰이더 실시간 컬러/광학 가속"
          >
            {gpuEnabled ? 'GPU WebGL2' : 'CSS Mode'}
          </button>
          <button
            type="button"
            onClick={() => setAbCompare((v) => !v)}
            className={`px-2 py-0.5 rounded font-bold border cursor-pointer ${abCompare ? 'bg-[#00E5FF]/20 border-[#00E5FF] text-[#00E5FF]' : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'}`}
            title="원본 vs 색보정 A/B 분할 비교"
          >
            A|B 비교
          </button>
          <button
            type="button"
            onClick={() => setShowSafeZone((v) => !v)}
            className={`px-2 py-0.5 rounded font-bold border cursor-pointer ${showSafeZone ? 'bg-rose-500/20 border-rose-500 text-rose-300' : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'}`}
            title="인스타그램 릴스 / 쇼츠 UI 가림 세이프존 표시"
          >
            세이프존
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {selectedClip && isSelectedClipActive && typeof toggleKeyframeAtPlayhead === 'function' && (
            <button
              type="button"
              onClick={() => toggleKeyframeAtPlayhead(selectedClip.id)}
              className={`px-2 py-0.5 rounded font-bold border cursor-pointer ${hasKeyframeHere ? 'bg-amber-400 text-black border-amber-300' : 'bg-white/5 border-white/15 text-amber-300 hover:bg-amber-500/20'}`}
              title="현재 재생 위치에 키프레임 추가/삭제"
            >
              ◆ KF
            </button>
          )}
          <span className="text-[#00E5FF] font-black">{formatSMPTE(playhead)}</span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-400">{formatSMPTE(projectDuration)}</span>
        </div>
      </div>

      {/* 중앙 9:16 마스터 시네마 뷰포트 */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center relative">
        <div
          ref={viewportRef}
          data-cinema-viewport="true"
          onClick={(e) => { e.stopPropagation(); handleViewportDoubleTap(); }}
          style={{ isolation: 'isolate' }}
          className="relative z-0 h-full max-h-[620px] aspect-[9/16] bg-[#020305] border border-white/12 rounded-2xl shadow-[0_25px_80px_rgba(0,0,0,0.98)] overflow-hidden flex items-center justify-center ring-1 ring-white/10 cursor-pointer"
          title="더블 탭 시 0초로 이동"
        >
          {activeClips.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center p-6 space-y-2 pointer-events-none z-0">
              <span className="text-3xl font-mono font-black text-zinc-700 tracking-wider">1080×1920</span>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-[#00E5FF] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF] animate-pulse" />NO SIGNAL • 9:16
              </div>
              <p className="text-[11px] text-zinc-500 font-medium">미디어 풀에서 영상이나 사진을 등록해주세요</p>
            </div>
          )}

          {snapGuideX && <div className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] pointer-events-none z-[180]" />}
          {snapGuideY && <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] pointer-events-none z-[180]" />}

          <div className="absolute inset-0 flex items-center justify-center pointer-events-none transition-transform duration-300 ease-out" style={{ transform: `translate(${punchZoom.offsetX}px, ${punchZoom.offsetY}px) scale(${punchZoom.scale})` }}>
            {[...allVisualClips]
              .sort((a, b) => getTrackZIndex(a.trackId) - getTrackZIndex(b.trackId))
              .map((clip) => {
                const start = clip.start || 0;
                const duration = clip.duration || 3.5;
                const inPoint = clip.inPoint || clip.mediaOffset || 0;
                const isActive = playhead >= start - 0.001 && playhead < start + duration;
                const zIndex = getTrackZIndex(clip.trackId);

                if (clip.type === 'adjustment') {
                  if (!isActive) return null;
                  const adjColorFilter = clip.colorBypass ? '' : generateCSSNativeFilter(clip.color || {});
                  const lutObj = !clip.colorBypass && clip.filterPreset && FILTERS?.[clip.filterPreset];
                  const adjBlur = clip.fx?.blur ? `blur(${clip.fx.blur}px)` : '';
                  const backdropVal = `${adjColorFilter} ${lutObj?.filter || ''} ${adjBlur}`.trim();
                  return (
                    <div key={clip.id} onClick={(e) => { e.stopPropagation(); selectClip(clip.id); }} className="absolute inset-0 pointer-events-none" style={{ zIndex, backdropFilter: backdropVal || 'none', WebkitBackdropFilter: backdropVal || 'none' }} />
                  );
                }

                const rawTf = evaluateClipTransform(clip, playhead);
                const tf = clip.type === 'text' && clip.style
                  ? {
                      ...rawTf,
                      x: clip.transform?.x ?? clip.style.positionX ?? rawTf.x,
                      y: clip.transform?.y ?? clip.style.positionY ?? rawTf.y,
                      scale: clip.transform?.scale ?? clip.style.scale ?? rawTf.scale,
                      rotate: clip.transform?.rotate ?? clip.style.rotation ?? rawTf.rotate
                    }
                  : rawTf;

                const crop = clip.crop || { left: 0, right: 0, top: 0, bottom: 0, softness: 0 };
                const fx = clip.fx || {};
                const filmic = clip.filmic || {};
                const optics = clip.optics || {};
                const dynamics = clip.dynamics || {};
                const maskCfg = clip.maskConfig || {};

                const timeFromStart = Math.max(0, playhead - start);
                const timeToEnd = Math.max(0, start + duration - playhead);
                const currentClipUrl = resolveClipUrl(clip);
                const isVideo = isVideoSource(clip, currentClipUrl);
                const isMatrixGrid = clip.gridConfig?.mode === 'freeform' || (clip.gridConfig?.mode === 'matrix' && ((clip.gridConfig?.rows || 1) > 1 || (clip.gridConfig?.cols || 1) > 1));
                const useWebGL = gpuEnabled && !gpuFailedIds[clip.id] && clip.type !== 'text' && !isMatrixGrid;

                if (isVideo && mediaRefs.current[clip.id]) {
                  const vRef = mediaRefs.current[clip.id];
                  const targetTime = Math.max(0, inPoint + timeFromStart * (clip.speed || 1.0));
                  const isTrackMuted = Boolean(entities?.tracks?.[clip.trackId]?.muted);
                  const clipVolume = isTrackMuted ? 0 : clip.volume ?? 100;

                  vRef.volume = Math.max(0, Math.min(1, clipVolume / 100));
                  vRef.muted = clipVolume === 0;
                  vRef.playbackRate = Math.max(0.25, Math.min(4.0, Math.abs((clip.speed || 1.0) * (playbackRate || 1.0))));

                  if (isActive) {
                    if (isPlaying && playbackRate > 0) {
                      if (vRef.paused) vRef.play().catch(() => { vRef.muted = true; vRef.play().catch(() => {}); });
                      if (Math.abs(vRef.currentTime - targetTime) > 0.25) vRef.currentTime = targetTime;
                    } else {
                      if (!vRef.paused) vRef.pause();
                      if (Math.abs(vRef.currentTime - targetTime) > 0.04) vRef.currentTime = targetTime;
                    }
                  } else if (!vRef.paused) {
                    vRef.pause();
                  }
                }

                let transTransform = '';
                let transOpacity = tf.opacity / 100;
                let transFilter = '';
                let transClipPath = '';
                const transDur = clip.transitionDuration || 0.4;

                if (!useWebGL && isActive && clip.transition && clip.transition !== 'none' && timeToEnd <= transDur && timeToEnd >= 0) {
                  const progress = 1 - timeToEnd / transDur;
                  const transEngine = TRANSITIONS[clip.transition] || TRANSITIONS.none;
                  if (transEngine?.compute) {
                    const res = transEngine.compute(progress);
                    transTransform = res.transform || '';
                    if (res.opacity !== undefined) transOpacity = res.opacity;
                    if (res.filter) transFilter = res.filter;
                    if (res.clipPath) transClipPath = res.clipPath;
                  }
                }

                const motionTransform = clip.type !== 'text' && typeof computeClipMotion === 'function' ? computeClipMotion(clip.animation, timeFromStart, duration) : '';
                const totalScale = tf.scale / 100;
                const compTransform = `translate(${tf.x}px, ${tf.y}px) scale(${totalScale * (tf.flipH ? -1 : 1)}, ${totalScale * (tf.flipV ? -1 : 1)}) rotate(${tf.rotate}deg) ${transTransform} ${motionTransform}`.trim();

                // CSS 폴백 필터 (WebGL2 미사용 또는 매트릭스 그리드일 때만 적용)
                let compFilter = 'none';
                if (!useWebGL && clip.type !== 'text') {
                  const mergedColor = {
                    ...(clip.color || {}),
                    ...(clip.colorGrade ? {
                      contrast: clip.colorGrade.contrast,
                      saturation: clip.colorGrade.saturation,
                      exposure: clip.colorGrade.exposure,
                      temperature: 6500 + (clip.colorGrade.temperature || 0) * 35,
                      tint: clip.colorGrade.tint || 0
                    } : {})
                  };
                  const exposureEv = Number(mergedColor.exposure || 0);
                  const exposureFilter = !clip.colorBypass && exposureEv !== 0 ? `brightness(${Math.max(0.15, Math.pow(2, exposureEv * 0.5)).toFixed(2)})` : '';
                  const nativeColorFilter = clip.colorBypass ? '' : generateCSSNativeFilter(mergedColor);
                  const lutKey = filmic.stock && filmic.stock !== 'none' ? filmic.stock : mergedColor.lut;
                  const unifiedLutCss = clip.colorBypass ? '' : ((lutKey && UNIFIED_LUT_CSS[lutKey]) || (clip.filterPreset && FILTERS?.[clip.filterPreset]?.filter) || '');
                  const blurVal = (fx.blur || 0) + (optics.blurRadius || 0);
                  const fxBlur = blurVal > 0 ? `blur(${blurVal}px)` : '';
                  compFilter = `${nativeColorFilter} ${exposureFilter} ${unifiedLutCss} ${fxBlur} ${transFilter}`.trim() || 'none';
                }

                const clipPathStyle = transClipPath || `inset(${crop.top}% ${crop.right}% ${crop.bottom}% ${crop.left}% round ${crop.softness || 0}px)`;
                const objectFitClass = clip.scaling === 'fit' ? 'object-contain' : 'object-cover';
                const hasMask = Boolean(maskCfg.enabled && maskCfg.maskDataUrl);

                return (
                  <div
                    key={clip.id}
                    onClick={(e) => { e.stopPropagation(); if (isActive) selectClip(clip.id); }}
                    className={`absolute inset-0 flex items-center justify-center select-none ${isActive ? 'cursor-pointer pointer-events-auto' : 'pointer-events-none opacity-0'}`}
                    style={{
                      transform: compTransform,
                      filter: compFilter,
                      clipPath: clip.type === 'text' ? 'none' : clipPathStyle,
                      maskImage: hasMask ? `url(${maskCfg.maskDataUrl})` : undefined,
                      WebkitMaskImage: hasMask ? `url(${maskCfg.maskDataUrl})` : undefined,
                      maskSize: hasMask ? 'cover' : undefined,
                      WebkitMaskSize: hasMask ? 'cover' : undefined,
                      opacity: isActive ? transOpacity : 0,
                      mixBlendMode: dynamics.blendMode || tf.blendMode,
                      zIndex: isActive ? zIndex : 0
                    }}
                  >
                    {clip.type === 'text' ? renderTextClip(clip) : renderMediaElement(clip, currentClipUrl, objectFitClass, isActive, useWebGL)}

                    {fx.letterbox && timeFromStart <= 2.0 && (
                      <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between overflow-hidden">
                        <div className="w-full bg-black transition-all ease-out" style={{ height: `${Math.max(0, (1 - timeFromStart / 2.0) * 12)}%` }} />
                        <div className="w-full bg-black transition-all ease-out" style={{ height: `${Math.max(0, (1 - timeFromStart / 2.0) * 12)}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
          </div>

          {/* DaVinci 스타일 A/B 분할 비교 드래그 핸들 */}
          {abCompare && (
            <div
              style={{ left: `${abSplitPct}%` }}
              onPointerDown={(e) => {
                e.stopPropagation();
                const rect = viewportRef.current?.getBoundingClientRect();
                if (!rect) return;
                const onMove = (ev) => {
                  const pct = Math.max(5, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
                  setAbSplitPct(Math.round(pct));
                };
                const onUp = () => {
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              }}
              className="absolute top-0 bottom-0 w-0.5 bg-[#00E5FF] z-[185] cursor-ew-resize shadow-[0_0_10px_#00E5FF]"
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 px-1.5 py-1 rounded-full bg-[#00E5FF] text-black font-mono text-[9px] font-black shadow-lg">
                ◀▶
              </div>
              <span className="absolute top-3 right-2 px-1.5 py-0.5 rounded bg-black/75 text-zinc-300 font-mono text-[8.5px] font-bold pointer-events-none">BEFORE</span>
              <span className="absolute top-3 left-2 px-1.5 py-0.5 rounded bg-[#00E5FF]/90 text-black font-mono text-[8.5px] font-black pointer-events-none">AFTER</span>
            </div>
          )}

          {/* Instagram Reels / YouTube Shorts 세이프존 오버레이 */}
          {showSafeZone && (
            <div className="absolute inset-0 z-[175] pointer-events-none">
              <div className="absolute top-0 inset-x-0 h-[12%] bg-rose-500/15 border-b border-dashed border-rose-400/70 flex items-end justify-center pb-1">
                <span className="text-[8.5px] font-mono text-rose-300 font-bold">TOP UI ZONE</span>
              </div>
              <div className="absolute bottom-0 inset-x-0 h-[22%] bg-rose-500/18 border-t border-dashed border-rose-400/70 flex items-start justify-center pt-1">
                <span className="text-[8.5px] font-mono text-rose-300 font-bold">REELS CAPTION & AUDIO ZONE (자막 회피)</span>
              </div>
              <div className="absolute right-0 top-[42%] bottom-[22%] w-[16%] bg-rose-500/15 border-l border-dashed border-rose-400/70 flex items-center justify-center">
                <span className="text-[8px] font-mono text-rose-300 font-bold -rotate-90 whitespace-nowrap">LIKE/SHARE</span>
              </div>
            </div>
          )}

          {/* 선택 클립 통합 기즈모 */}
          {selectedClip && isSelectedClipActive && selectedClip.type !== 'adjustment' && selectedEvaluatedTf && (
            <div className="absolute inset-0 z-[170] pointer-events-none border-2 border-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.6)]" style={{ transform: `translate(${selectedEvaluatedTf.x}px, ${selectedEvaluatedTf.y}px) scale(${selectedEvaluatedTf.scale / 100}) rotate(${selectedEvaluatedTf.rotate}deg)` }}>
              <div onPointerDown={(e) => startGizmoAction(e, 'move')} className="absolute inset-4 cursor-move pointer-events-auto bg-[#00E5FF]/5 hover:bg-[#00E5FF]/15 touch-none" />
              {gizmoAction && (
                <div className="absolute top-2 left-2 bg-black/90 backdrop-blur-md px-2.5 py-1 rounded font-mono text-[9px] text-[#00E5FF] font-black border border-white/20 pointer-events-none shadow-lg">
                  X: {Math.round(selectedEvaluatedTf.x)}px • Y: {Math.round(selectedEvaluatedTf.y)}px • {Math.round(selectedEvaluatedTf.scale)}% • {Math.round(selectedEvaluatedTf.rotate)}°
                </div>
              )}
              {['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((pos) => (
                <div
                  key={pos}
                  onPointerDown={(e) => startGizmoAction(e, 'scale', pos)}
                  className={`absolute w-4.5 h-4.5 bg-white border-2 border-[#00E5FF] rounded-xs cursor-nwse-resize pointer-events-auto shadow-md active:scale-125 transition-transform touch-none ${
                    pos === 'top-left' ? '-top-2.5 -left-2.5' : pos === 'top-right' ? '-top-2.5 -right-2.5' : pos === 'bottom-left' ? '-bottom-2.5 -left-2.5' : '-bottom-2.5 -right-2.5'
                  }`}
                />
              ))}
              <div className="absolute left-1/2 -top-11 -translate-x-1/2 flex flex-col items-center pointer-events-auto">
                <div onPointerDown={(e) => startGizmoAction(e, 'rotate')} className="w-5.5 h-5.5 rounded-full bg-[#00E5FF] border-2 border-white shadow-2xl cursor-grab active:cursor-grabbing hover:scale-125 transition-transform flex items-center justify-center text-[10px] text-black font-black touch-none">↻</div>
                <div className="w-0.5 h-5.5 bg-[#00E5FF]" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 하단 프레임 정밀 트랜스포트 바 */}
      <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101218]/92 border border-white/10 text-[10.5px] font-mono shrink-0 shadow-lg">
        <button type="button" onClick={() => { setIsPlaying(false); setPlayhead(0); }} className="px-2 py-0.5 rounded hover:bg-white/10 text-zinc-300 cursor-pointer" title="처음으로">⏮</button>
        <button type="button" onClick={() => { setIsPlaying(false); setPlayhead(Math.max(0, Number((playhead - 1 / 30).toFixed(3)))); }} className="px-1.5 py-0.5 rounded hover:bg-white/10 text-zinc-300 cursor-pointer" title="-1 프레임">-1F</button>
        <button
          type="button"
          onClick={() => setIsPlaying(!isPlaying)}
          className="px-3 py-0.5 rounded-full bg-[#00E5FF] text-black font-black cursor-pointer"
        >
          {isPlaying ? '❚❚' : '▶'}
        </button>
        <button type="button" onClick={() => { setIsPlaying(false); setPlayhead(Math.min(projectDuration, Number((playhead + 1 / 30).toFixed(3)))); }} className="px-1.5 py-0.5 rounded hover:bg-white/10 text-zinc-300 cursor-pointer" title="+1 프레임">+1F</button>
      </div>
    </div>
  );
}