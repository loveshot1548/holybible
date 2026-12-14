// src/engine/ExportEngine.js
// Commercial SaaS Master Export Engine — WebGL2 GPU Shader Compositor + 4-Band EQ/Pan/Ducking OfflineAudioContext + H.264 MP4
import { useState, useRef, useCallback, useEffect } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { useNLEStore } from '../store/useNLEStore';
import { evaluateClipTransform } from './KeyframeEngine';
import { generateCSSNativeFilter } from './ColorMatrixEngine';
import { FILTERS, TRANSITIONS } from './EffectsLibrary';
import { OpenCapReelsEngine, VIRAL_CAPTION_STYLES } from './OpenCapReelsEngine';
import { CinemaWebGLRenderer } from './CinemaWebGLRenderer';

/**
 * 1080x1920 오프스크린 컴포지터용 미디어 로더 (마스크 이미지 포함)
 */
const EXPORT_SLOT_LUT_CSS = {
  none: 'none',
  cinema_warm: 'contrast(1.08) saturate(1.18) sepia(0.15)',
  teal_orange: 'contrast(1.15) saturate(1.25) hue-rotate(-5deg)',
  noir_bw: 'grayscale(1) contrast(1.25)',
  vintage_fade: 'contrast(0.92) brightness(1.05) sepia(0.25)',
  vivid_pop: 'contrast(1.12) saturate(1.45)'
};

function computeExportGridSeqOrder(totalCells, rows, cols, pattern = 'cascade_lr') {
  const indices = Array.from({ length: totalCells }, (_, i) => i);
  if (pattern === 'cascade_lr') return indices;
  if (pattern === 'wave') {
    return [...indices].sort((a, b) => (Math.floor(a / cols) + (a % cols)) - (Math.floor(b / cols) + (b % cols)));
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

function isUrlVideo(url, fallbackType = 'image') {
  if (!url) return fallbackType === 'video';
  if (url.startsWith('data:video') || /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(url)) return true;
  if (url.startsWith('data:image') || /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url)) return false;
  return fallbackType === 'video';
}

async function loadMediaAssetByUrl(url, isVideo) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    if (isVideo) {
      const vid = document.createElement('video');
      vid.crossOrigin = 'anonymous';
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'auto';
      vid.onloadeddata = () => resolve({ type: 'video', el: vid });
      vid.onerror = () => resolve(null);
      vid.src = url;
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve({ type: 'image', el: img });
      img.onerror = () => resolve(null);
      img.src = url;
    }
  });
}

async function preloadVisualAssets(clips) {
  const assetMap = new Map();
  const urlTypeMap = new Map();

  clips.forEach((c) => {
    if (c.url) urlTypeMap.set(c.url, c.type === 'video');
  });

  await Promise.all(
    clips.map(async (clip) => {
      if (clip.maskConfig?.enabled && clip.maskConfig?.maskDataUrl && !assetMap.has(`mask_${clip.id}`)) {
        const mAsset = await loadMediaAssetByUrl(clip.maskConfig.maskDataUrl, false);
        if (mAsset) assetMap.set(`mask_${clip.id}`, { type: 'mask', el: mAsset.el });
      }

      if (clip.url && !assetMap.has(clip.id)) {
        const loaded = await loadMediaAssetByUrl(clip.url, clip.type === 'video');
        if (loaded) {
          assetMap.set(clip.id, loaded);
          if (!assetMap.has(`url_${clip.url}`)) assetMap.set(`url_${clip.url}`, loaded);
        }
      }

      // 그리드 셀 내부 미디어(cellMedia)까지 모두 사전 프리로드
      const cellMedia = clip.gridConfig?.cellMedia;
      if (cellMedia && typeof cellMedia === 'object') {
        const urls = Object.values(cellMedia).filter(Boolean);
        await Promise.all(
          urls.map(async (u) => {
            const key = `url_${u}`;
            if (assetMap.has(key)) return;
            const guessVideo = urlTypeMap.has(u) ? urlTypeMap.get(u) : isUrlVideo(u, 'image');
            const loaded = await loadMediaAssetByUrl(u, guessVideo);
            if (loaded) assetMap.set(key, loaded);
          })
        );
      }
    })
  );
  return assetMap;
}

/**
 * 비디오 엘리먼트를 지정 초(sec)로 정밀 시킹 후 seeked 완료 대기
 */
function seekVideoExact(videoEl, targetSec) {
  return new Promise((resolve) => {
    if (!videoEl || !Number.isFinite(targetSec)) return resolve();
    const clamped = Math.max(0, Math.min(videoEl.duration || targetSec, targetSec));
    if (Math.abs(videoEl.currentTime - clamped) < 0.015) return resolve();

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      videoEl.removeEventListener('seeked', finish);
      resolve();
    };
    videoEl.addEventListener('seeked', finish, { once: true });
    videoEl.currentTime = clamped;
    setTimeout(finish, 180);
  });
}

/**
 * OfflineAudioContext 기반 멀티트랙 오디오 믹싱
 * (A1~A3 + 비디오 오디오 + 볼륨/페이드 + 4-Band EQ + 스테레오 패닝 + 오토 더킹)
 */
async function mixProjectAudioToWav(clips, totalDurationSec) {
  const audioSources = clips.filter(
    (c) => (c.type === 'audio' || c.type === 'video') && c.url && (c.volume ?? 100) > 0 && !c._trackMuted
  );
  if (audioSources.length === 0) return null;

  // 음성/대사 구간(V1, A1) 수집 -> A2 오토 더킹(Sidechain) 자동화
  const speechIntervals = audioSources
    .filter((c) => c.trackId === 'V1' || c.trackId === 'A1')
    .map((c) => ({ start: Math.max(0, c.start || 0), end: Math.max(0, (c.start || 0) + (c.duration || 0)) }));

  const sampleRate = 48000;
  const totalSamples = Math.max(1, Math.ceil(totalDurationSec * sampleRate));
  const offlineCtx = new OfflineAudioContext(2, totalSamples, sampleRate);
  let mixedCount = 0;

  for (const clip of audioSources) {
    try {
      const resp = await fetch(clip.url);
      const arrBuf = await resp.arrayBuffer();
      const decoded = await offlineCtx.decodeAudioData(arrBuf);

      const src = offlineCtx.createBufferSource();
      src.buffer = decoded;
      src.playbackRate.value = Math.max(0.25, Math.min(4.0, clip.speed || 1.0));

      let tailNode = src;

      // 1. 4-Band Parametric EQ (AudioInspector 1:1 반영)
      const eq = clip.eq || {};
      if (eq.low || eq.mid || eq.high || eq.air) {
        const bands = [
          { type: 'lowshelf', freq: 250, gain: eq.low || 0 },
          { type: 'peaking', freq: 1000, gain: eq.mid || 0 },
          { type: 'peaking', freq: 4000, gain: eq.high || 0 },
          { type: 'highshelf', freq: 10000, gain: eq.air || 0 }
        ];
        bands.forEach((b) => {
          if (Math.abs(b.gain) < 0.05) return;
          const filter = offlineCtx.createBiquadFilter();
          filter.type = b.type;
          filter.frequency.value = b.freq;
          filter.gain.value = b.gain;
          tailNode.connect(filter);
          tailNode = filter;
        });
      }

      // 2. Stereo Panning
      if (typeof offlineCtx.createStereoPanner === 'function' && clip.pan) {
        const panner = offlineCtx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, (clip.pan || 0) / 100));
        tailNode.connect(panner);
        tailNode = panner;
      }

      // 3. Gain + Fade In/Out + Auto Ducking
      const gainNode = offlineCtx.createGain();
      const baseVol = Math.max(0, Math.min(2.0, (clip.volume ?? 100) / 100));
      const start = Math.max(0, clip.start || 0);
      const dur = Math.max(0.1, clip.duration || decoded.duration);
      const offset = Math.max(0, clip.inPoint || clip.mediaOffset || 0);

      gainNode.gain.setValueAtTime(baseVol, start);

      if (clip.autoDucking && clip.trackId === 'A2' && speechIntervals.length > 0) {
        const duckDb = clip.duckingAmount ?? -18;
        const duckLinear = baseVol * Math.pow(10, duckDb / 20);
        const attack = Math.max(0.05, (clip.duckingAttack ?? 120) / 1000);
        const release = Math.max(0.1, (clip.duckingRelease ?? 350) / 1000);

        speechIntervals.forEach((iv) => {
          if (iv.end <= start || iv.start >= start + dur) return;
          const dStart = Math.max(start, iv.start);
          const dEnd = Math.min(start + dur, iv.end);
          gainNode.gain.setValueAtTime(baseVol, Math.max(start, dStart - 0.01));
          gainNode.gain.linearRampToValueAtTime(duckLinear, dStart + attack);
          gainNode.gain.setValueAtTime(duckLinear, Math.max(dStart + attack, dEnd - 0.01));
          gainNode.gain.linearRampToValueAtTime(baseVol, Math.min(start + dur, dEnd + release));
        });
      }

      if (clip.fadeIn > 0) {
        gainNode.gain.setValueAtTime(0.001, start);
        gainNode.gain.linearRampToValueAtTime(baseVol, start + Math.min(clip.fadeIn, dur * 0.45));
      }
      if (clip.fadeOut > 0) {
        const fadeStart = Math.max(start, start + dur - Math.min(clip.fadeOut, dur * 0.45));
        gainNode.gain.setValueAtTime(baseVol, fadeStart);
        gainNode.gain.linearRampToValueAtTime(0.001, start + dur);
      }

      tailNode.connect(gainNode);
      gainNode.connect(offlineCtx.destination);
      src.start(start, offset, dur);
      mixedCount++;
    } catch (_) {}
  }

  if (mixedCount === 0) return null;
  const rendered = await offlineCtx.startRendering();
  return audioBufferToWavUint8(rendered);
}

function audioBufferToWavUint8(abuffer) {
  const numOfChan = abuffer.numberOfChannels;
  const length = abuffer.length * numOfChan * 2 + 44;
  const view = new DataView(new ArrayBuffer(length));
  let pos = 0;
  const set16 = (d) => { view.setUint16(pos, d, true); pos += 2; };
  const set32 = (d) => { view.setUint32(pos, d, true); pos += 4; };

  set32(0x46464952); set32(length - 8); set32(0x45564157); set32(0x20746d66);
  set16(16); set16(1); set16(numOfChan); set32(abuffer.sampleRate);
  set32(abuffer.sampleRate * 2 * numOfChan); set16(numOfChan * 2); set16(16);
  set32(0x61746164); set32(length - pos - 4);

  const channels = [];
  for (let i = 0; i < numOfChan; i++) channels.push(abuffer.getChannelData(i));
  for (let i = 0; i < abuffer.length; i++) {
    for (let ch = 0; ch < numOfChan; ch++) {
      let sample = Math.max(-1, Math.min(1, channels[ch][i]));
      sample = (sample < 0 ? sample * 32768 : sample * 32767) | 0;
      view.setInt16(pos, sample, true);
      pos += 2;
    }
  }
  return new Uint8Array(view.buffer);
}

export function useExportEngine() {
  const ffmpegRef = useRef(new FFmpeg());
  const [isLoaded, setIsLoaded] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [statusText, setStatusText] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadFFmpeg = async () => {
      const ffmpeg = ffmpegRef.current;
      if (ffmpeg.loaded) {
        if (isMounted) setIsLoaded(true);
        return;
      }
      try {
        const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
        ffmpeg.on('progress', ({ progress }) => {
          if (isMounted) setExportProgress((prev) => Math.max(prev, Math.min(99, 75 + Math.round(progress * 24))));
        });
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm')
        });
        if (isMounted) setIsLoaded(true);
      } catch (_) {
        if (isMounted) setIsLoaded(true);
      }
    };
    loadFFmpeg();
    return () => { isMounted = false; };
  }, []);

  const triggerDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  /**
   * 매트릭스 그리드 (4분할 스플릿 / 2x2 / 3x3 순차 점등) 오프스크린 1:1 렌더러
   */
  const drawMatrixGridClip = async (ctx, width, height, clip, t, assetMap) => {
    const grid = clip.gridConfig || {};
    const isFreeformGrid = grid.mode === 'freeform' && Array.isArray(grid.freeformSlots) && grid.freeformSlots.length > 0;
    const rows = grid.rows || 2;
    const cols = grid.cols || 2;
    const isAsym = ['1top_2bot', '2top_1bot', 'center_hero_5'].includes(grid.topologyPreset);
    const totalSlots = isFreeformGrid
      ? grid.freeformSlots.length
      : grid.topologyPreset === 'center_hero_5' ? 5 : isAsym ? 3 : rows * cols;
    const cellMedia = grid.cellMedia || {};
    const cellTransforms = grid.cellTransforms || {};

    const uiScale = width / 360;
    const outerMargin = (grid.outerMargin ?? 6) * uiScale;
    const gap = (grid.gap ?? 4) * uiScale;
    const radius = (grid.cellRadius ?? 6) * uiScale;
    const borderW = (grid.borderWidth ?? 1) * uiScale;
    const borderColor = grid.borderColor || '#27272A';

    const localT = Math.max(0, t - (clip.start || 0));
    const clipDur = Math.max(0.5, clip.duration || 3.5);
    const seqOrder = computeExportGridSeqOrder(totalSlots, rows, cols, grid.sequencePattern || 'cascade_lr');
    const pushScale = grid.globalPushIn
      ? 1 + ((grid.globalPushSpeed || 4) / 100) * Math.min(1, localT / clipDur)
      : 1;

    ctx.save();
    ctx.fillStyle = grid.canvasBgColor || '#050507';
    ctx.fillRect(0, 0, width, height);

    if (pushScale !== 1) {
      ctx.translate(width / 2, height / 2);
      ctx.scale(pushScale, pushScale);
      ctx.translate(-width / 2, -height / 2);
    }

    const slotRects = [];
    if (isFreeformGrid) {
      grid.freeformSlots.forEach((ff, idx) => {
        slotRects.push({
          idx,
          x: (ff.leftPct / 100) * width,
          y: (ff.topPct / 100) * height,
          w: (ff.widthPct / 100) * width,
          h: (ff.heightPct / 100) * height,
          tilt: ff.tilt || 0,
          zIndex: ff.zIndex || idx + 1
        });
      });
      slotRects.sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    } else {
      const innerW = width - outerMargin * 2;
      const innerH = height - outerMargin * 2;
      const cellW = (innerW - gap * (cols - 1)) / cols;
      const cellH = (innerH - gap * (rows - 1)) / rows;

      // 각 슬롯의 (col, row, colSpan, rowSpan) 좌표 계산
      const occupied = Array.from({ length: rows + 4 }, () => Array(cols).fill(false));
      for (let idx = 0; idx < totalSlots; idx++) {
        const ct = cellTransforms[idx] || {};
        const presetSpanTwo =
          (grid.topologyPreset === '1top_2bot' && idx === 0) ||
          (grid.topologyPreset === '2top_1bot' && idx === 2) ||
          (grid.topologyPreset === 'center_hero_5' && idx === 0);
        const cSpan = Math.min(cols, ct.colSpan > 1 ? ct.colSpan : presetSpanTwo ? 2 : 1);
        const rSpan = Math.min(rows, ct.rowSpan > 1 ? ct.rowSpan : 1);

        let placedR = 0;
        let placedC = 0;
        let found = false;
        for (let r = 0; r < occupied.length && !found; r++) {
          for (let c = 0; c <= cols - cSpan; c++) {
            let free = true;
            for (let dr = 0; dr < rSpan && free; dr++) {
              for (let dc = 0; dc < cSpan; dc++) {
                if (occupied[r + dr]?.[c + dc]) { free = false; break; }
              }
            }
            if (free) {
              placedR = r;
              placedC = c;
              for (let dr = 0; dr < rSpan; dr++) {
                for (let dc = 0; dc < cSpan; dc++) {
                  if (occupied[r + dr]) occupied[r + dr][c + dc] = true;
                }
              }
              found = true;
              break;
            }
          }
        }
        const x = outerMargin + placedC * (cellW + gap);
        const y = outerMargin + placedR * (cellH + gap);
        const w = cellW * cSpan + gap * (cSpan - 1);
        const h = cellH * rSpan + gap * (rSpan - 1);
        slotRects.push({ idx, x, y, w, h, tilt: 0 });
      }
    }

    for (const slot of slotRects) {
      const { idx, x, y, w, h } = slot;
      const u = cellMedia[idx] || clip.url;
      const slotAsset = assetMap.get(`url_${u}`) || assetMap.get(clip.id);
      if (!slotAsset?.el) continue;

      const ct = cellTransforms[idx] || {};
      if (slotAsset.type === 'video') {
        const slotVidTime = (ct.inPoint || 0) + localT * (clip.speed || 1.0);
        await seekVideoExact(slotAsset.el, slotVidTime);
      }

      let cellOpacity = (ct.opacity ?? 100) / 100;
      let cellScale = 1;
      let cellOffsetY = 0;
      let wipeRatio = 0;
      let flashBright = 1;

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
          if (fxMode === 'punch_in') cellScale = 0.72;
          else if (fxMode === 'slide_up') cellOffsetY = 30 * uiScale;
          else if (fxMode === 'anamorphic_wipe') wipeRatio = 0.5;
        } else if (p < 1) {
          if (fxMode === 'punch_in') {
            cellScale = p < 0.7 ? 0.72 + (p / 0.7) * 0.36 : 1.08 - ((p - 0.7) / 0.3) * 0.08;
            cellOpacity *= Math.min(1, p * 2.4);
          } else if (fxMode === 'film_flash') {
            cellOpacity *= easeOut;
            flashBright = 1 + Math.sin(p * Math.PI) * 1.4;
          } else if (fxMode === 'slide_up') {
            cellOffsetY = (1 - easeOut) * 30 * uiScale;
            cellOpacity *= easeOut;
          } else if (fxMode === 'anamorphic_wipe') {
            wipeRatio = (1 - easeOut) * 0.5;
          } else if (fxMode === 'dissolve') {
            cellOpacity *= easeOut;
          }
        }
      }

      if (cellOpacity <= 0.005) continue;

      ctx.save();
      ctx.globalAlpha = cellOpacity;

      const cx = x + w / 2;
      const cy = y + h / 2 + cellOffsetY;
      ctx.translate(cx, cy);
      if (slot.tilt) ctx.rotate((slot.tilt * Math.PI) / 180);
      ctx.scale(cellScale, cellScale);

      // 슬롯 클리핑 (라운드 모서리 + 와이프)
      const clipInsetX = w * wipeRatio;
      ctx.beginPath();
      ctx.roundRect(-w / 2 + clipInsetX, -h / 2, Math.max(1, w - clipInsetX * 2), h, radius);
      ctx.clip();

      const sW = slotAsset.el.videoWidth || slotAsset.el.naturalWidth || w;
      const sH = slotAsset.el.videoHeight || slotAsset.el.naturalHeight || h;
      const fitScale = ct.fit === 'contain' ? Math.min(w / sW, h / sH) : Math.max(w / sW, h / sH);
      const drawW = ct.fit === 'fill' ? w : sW * fitScale;
      const drawH = ct.fit === 'fill' ? h : sH * fitScale;

      const lutCss = EXPORT_SLOT_LUT_CSS[ct.lut || 'none'] || 'none';
      const brightCss = flashBright > 1.01 ? `brightness(${flashBright.toFixed(2)})` : '';
      const combinedFilter = `${lutCss !== 'none' ? lutCss : ''} ${brightCss}`.trim();
      ctx.filter = combinedFilter || 'none';

      ctx.save();
      ctx.translate((ct.x || 0) * uiScale, (ct.y || 0) * uiScale);
      ctx.rotate(((ct.rotate || 0) * Math.PI) / 180);
      ctx.scale(((ct.scale || 100) / 100) * (ct.flipX ? -1 : 1), (ct.scale || 100) / 100);
      ctx.drawImage(slotAsset.el, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      ctx.filter = 'none';

      // 슬롯 라벨 뱃지
      if (ct.label && cellOpacity > 0.2) {
        ctx.font = `700 ${8.5 * uiScale}px monospace`;
        const lblW = ctx.measureText(ct.label).width + 10 * uiScale;
        const lblH = 15 * uiScale;
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.beginPath();
        ctx.roundRect(-w / 2 + 6 * uiScale, h / 2 - lblH - 6 * uiScale, lblW, lblH, 4 * uiScale);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(ct.label, -w / 2 + 11 * uiScale, h / 2 - lblH / 2 - 6 * uiScale);
      }

      // 슬롯 테두리
      if (borderW > 0 && borderColor !== 'transparent') {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = borderW;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, radius);
        ctx.stroke();
      }

      ctx.restore();
    }

    ctx.restore();
  };

  /**
   * 1080x1920 오프스크린 캔버스에 WebGL2 GPU 셰이더 + 매트릭스 그리드 + 키프레임/셰이크 + 마스크 + 자막 1:1 합성
   */
  const drawFrameAtTime = async (ctx, width, height, t, visualClips, textClips, assetMap, gpuContext) => {
    ctx.fillStyle = '#020305';
    ctx.fillRect(0, 0, width, height);

    const uiScale = width / 360;
    const activeVisuals = visualClips.filter((c) => t >= (c.start || 0) && t < (c.start || 0) + (c.duration || 3.5));

    for (const clip of activeVisuals) {
      const isMatrixGrid =
        (clip.gridConfig?.mode === 'freeform' && Array.isArray(clip.gridConfig?.freeformSlots) && clip.gridConfig.freeformSlots.length > 0) ||
        (clip.gridConfig?.mode === 'matrix' &&
        ((clip.gridConfig?.rows || 1) > 1 || (clip.gridConfig?.cols || 1) > 1));

      if (isMatrixGrid) {
        await drawMatrixGridClip(ctx, width, height, clip, t, assetMap);
        continue;
      }

      const asset = assetMap.get(clip.id);
      if (!asset?.el) continue;

      const localTime = Math.max(0, t - (clip.start || 0));
      const timeToEnd = Math.max(0, (clip.start || 0) + (clip.duration || 3.5) - t);

      if (asset.type === 'video') {
        const targetVideoTime = (clip.inPoint || clip.mediaOffset || 0) + localTime * (clip.speed || 1.0);
        await seekVideoExact(asset.el, targetVideoTime);
      }

      const tf = evaluateClipTransform(clip, t);
      const srcW = asset.el.videoWidth || asset.el.naturalWidth || width;
      const srcH = asset.el.videoHeight || asset.el.naturalHeight || height;
      const baseScale = clip.scaling === 'fit' ? Math.min(width / srcW, height / srcH) : Math.max(width / srcW, height / srcH);
      const drawW = srcW * baseScale;
      const drawH = srcH * baseScale;

      let alpha = Math.max(0, Math.min(1, (tf.opacity ?? 100) / 100));
      let drawSource = asset.el;
      let usedGpu = false;

      // ★ WebGL2 GPU 셰이더 1:1 렌더링 (Lift/Gamma/Gain, 필름 스톡, 할레이션, 렌즈 왜곡, 플레어, 그레인, GPU 트랜지션)
      if (gpuContext?.renderer?.ready) {
        try {
          if (gpuContext.canvas.width !== Math.min(1080, srcW) || gpuContext.canvas.height !== Math.min(1920, srcH)) {
            gpuContext.canvas.width = Math.max(2, Math.min(1080, srcW));
            gpuContext.canvas.height = Math.max(2, Math.min(1920, srcH));
          }
          if (gpuContext.renderer.renderFrame(asset.el, clip, t)) {
            drawSource = gpuContext.canvas;
            usedGpu = true;
          }
        } catch (_) {
          usedGpu = false;
        }
      }

      if (!usedGpu) {
        const transDur = clip.transitionDuration || 0.4;
        if (clip.transition && clip.transition !== 'none' && timeToEnd <= transDur) {
          const p = 1 - timeToEnd / transDur;
          const transObj = TRANSITIONS[clip.transition];
          if (transObj?.compute) {
            const res = transObj.compute(p);
            if (res.opacity !== undefined) alpha *= res.opacity;
          }
        }
      }

      const maskAsset = clip.maskConfig?.enabled ? assetMap.get(`mask_${clip.id}`) : null;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = tf.blendMode && tf.blendMode !== 'normal' ? tf.blendMode : 'source-over';
      if (!usedGpu && !clip.colorBypass) {
        const cssColor = generateCSSNativeFilter(clip.color || {});
        const lutCss = clip.filterPreset && FILTERS[clip.filterPreset]?.filter ? FILTERS[clip.filterPreset].filter : '';
        ctx.filter = `${cssColor} ${lutCss}`.trim() || 'none';
      } else {
        ctx.filter = 'none';
      }

      if (maskAsset?.el) {
        if (!gpuContext.maskScratch) {
          gpuContext.maskScratch = document.createElement('canvas');
          gpuContext.maskScratch.width = width;
          gpuContext.maskScratch.height = height;
        }
        const mCtx = gpuContext.maskScratch.getContext('2d');
        mCtx.clearRect(0, 0, width, height);
        mCtx.save();
        mCtx.translate(width / 2 + tf.x * uiScale, height / 2 + tf.y * uiScale);
        mCtx.rotate((tf.rotate * Math.PI) / 180);
        mCtx.scale((tf.scale / 100) * (tf.flipH ? -1 : 1), (tf.scale / 100) * (tf.flipV ? -1 : 1));
        mCtx.drawImage(drawSource, -drawW / 2, -drawH / 2, drawW, drawH);
        mCtx.restore();
        mCtx.globalCompositeOperation = 'destination-in';
        mCtx.drawImage(maskAsset.el, 0, 0, width, height);
        mCtx.globalCompositeOperation = 'source-over';
        ctx.drawImage(gpuContext.maskScratch, 0, 0, width, height);
      } else {
        ctx.translate(width / 2 + tf.x * uiScale, height / 2 + tf.y * uiScale);
        ctx.rotate((tf.rotate * Math.PI) / 180);
        ctx.scale((tf.scale / 100) * (tf.flipH ? -1 : 1), (tf.scale / 100) * (tf.flipV ? -1 : 1));
        ctx.drawImage(drawSource, -drawW / 2, -drawH / 2, drawW, drawH);
      }
      ctx.restore();

      // 시네마스코프 레터박스 바
      if (clip.fx?.letterbox && localTime <= 2.0) {
        const barH = Math.max(0, (1 - localTime / 2.0) * height * 0.12);
        if (barH > 0.5) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, width, barH);
          ctx.fillRect(0, height - barH, width, barH);
        }
      }
    }

    // 키네틱 자막 · 에디토리얼 타이틀 · 매거진 세리프 카드 1:1 합성
    if (textClips.length > 0) {
      OpenCapReelsEngine.renderKineticReelsCaptions(ctx, width, height, t, textClips, VIRAL_CAPTION_STYLES.HORMOZI_NEON);
    }
  };

  /**
   * 마스터 렌더링 진입점 (WebGL2 GPU 합성 + 멀티트랙 EQ/더킹 오디오 + H.264 MP4 출력)
   */
  const renderProject = useCallback(async (_unusedEl, _unusedAudio, durationSec, options = {}) => {
    const fps = options.fps || 30;
    const width = options.width || 1080;
    const height = options.height || 1920;

    const state = useNLEStore.getState();
    const targetDuration = Math.max(1, durationSec || state.projectDuration || 5);
    const filename = `GTC_REELS_${Date.now()}.mp4`;

    const visualClips = [];
    const textClips = [];
    const allAudioClips = [];

    (state.trackList || []).slice().reverse().forEach((tId) => {
      const track = state.entities?.tracks?.[tId];
      if (!track || track.hidden) return;
      (track.clipIds || []).forEach((cId) => {
        const c = state.entities?.clips?.[cId];
        if (!c) return;
        const enriched = { ...c, _trackMuted: Boolean(track.muted) };
        if (c.type === 'video' || c.type === 'image') visualClips.push(enriched);
        else if (c.type === 'text') textClips.push(enriched);
        if (c.type === 'audio' || c.type === 'video') allAudioClips.push(enriched);
      });
    });

    if (visualClips.length === 0 && textClips.length === 0) {
      alert('내보낼 영상·사진 또는 자막이 타임라인에 없습니다.');
      return;
    }

    state.setIsPlaying(false);

    // 오프스크린 WebGL2 GPU 컴포지터 초기화
    const gpuCanvas = document.createElement('canvas');
    gpuCanvas.width = width;
    gpuCanvas.height = height;
    const gpuRenderer = new CinemaWebGLRenderer(gpuCanvas);
    const gpuContext = { canvas: gpuCanvas, renderer: gpuRenderer };

    try {
      setExportProgress(5);
      setStatusText('1/4. 미디어 에셋 및 4-Band EQ/더킹 오디오 믹싱 중...');
      const [assetMap, mixedWavBytes] = await Promise.all([
        preloadVisualAssets(visualClips),
        mixProjectAudioToWav(allAudioClips, targetDuration)
      ]);

      setExportProgress(18);
      setStatusText(`2/4. ${width}×${height} ${gpuRenderer.ready ? 'WebGL2 GPU' : '2D'} 프레임 합성 중...`);

      const offCanvas = document.createElement('canvas');
      offCanvas.width = width;
      offCanvas.height = height;
      const ctx = offCanvas.getContext('2d');

      const stream = offCanvas.captureStream(fps);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 14_000_000 });
      const chunks = [];
      recorder.ondataavailable = (e) => { if (e.data?.size > 0) chunks.push(e.data); };
      const stopPromise = new Promise((res) => { recorder.onstop = res; });

      recorder.start();
      const totalFrames = Math.ceil(targetDuration * fps);

      for (let i = 0; i < totalFrames; i++) {
        const t = i / fps;
        await drawFrameAtTime(ctx, width, height, t, visualClips, textClips, assetMap, gpuContext);
        await new Promise((r) => setTimeout(r, Math.round(1000 / fps)));
        setExportProgress(Math.min(72, 18 + Math.round((i / totalFrames) * 54)));
        setStatusText(`GPU 프레임 렌더링 중... (${i + 1}/${totalFrames})`);
      }

      recorder.stop();
      await stopPromise;

      const rawVideoBlob = new Blob(chunks, { type: mimeType });
      const ffmpeg = ffmpegRef.current;

      if (ffmpeg.loaded) {
        setExportProgress(75);
        setStatusText('3/4. H.264 MP4 + 48kHz AAC 오디오 먹싱 중...');

        const vName = `in_${Date.now()}.webm`;
        const aName = `in_${Date.now()}.wav`;
        const outName = `out_${Date.now()}.mp4`;

        await ffmpeg.writeFile(vName, new Uint8Array(await rawVideoBlob.arrayBuffer()));

        const args = ['-i', vName];
        if (mixedWavBytes) {
          await ffmpeg.writeFile(aName, mixedWavBytes);
          args.push('-i', aName, '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-shortest');
        }
        args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'veryfast', '-movflags', '+faststart', outName);

        await ffmpeg.exec(args);
        const mp4Data = await ffmpeg.readFile(outName);
        const finalBlob = new Blob([mp4Data.buffer], { type: 'video/mp4' });

        await ffmpeg.deleteFile(vName).catch(() => {});
        if (mixedWavBytes) await ffmpeg.deleteFile(aName).catch(() => {});
        await ffmpeg.deleteFile(outName).catch(() => {});

        setExportProgress(100);
        setStatusText('내보내기 완료!');
        triggerDownload(finalBlob, filename);
      } else {
        setExportProgress(100);
        setStatusText('내보내기 완료! (WebM)');
        triggerDownload(rawVideoBlob, filename.replace('.mp4', '.webm'));
      }
    } catch (err) {
      console.error('[ExportEngine] 렌더링 오류:', err);
      alert('영상 내보내기 실패: ' + err.message);
    } finally {
      gpuRenderer.dispose();
      useNLEStore.setState({ isPlaying: false, playhead: 0 });
      setTimeout(() => {
        setExportProgress(0);
        setStatusText('');
      }, 1600);
    }
  }, []);

  return { isLoaded, exportProgress, statusText, renderProject };
}