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
async function preloadVisualAssets(clips) {
  const assetMap = new Map();
  await Promise.all(
    clips.map(async (clip) => {
      if (clip.maskConfig?.enabled && clip.maskConfig?.maskDataUrl && !assetMap.has(`mask_${clip.id}`)) {
        await new Promise((resolve) => {
          const mImg = new Image();
          mImg.crossOrigin = 'anonymous';
          mImg.onload = () => {
            assetMap.set(`mask_${clip.id}`, { type: 'mask', el: mImg });
            resolve();
          };
          mImg.onerror = () => resolve();
          mImg.src = clip.maskConfig.maskDataUrl;
        });
      }

      if (!clip.url || assetMap.has(clip.id)) return;
      if (clip.type === 'image') {
        await new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            assetMap.set(clip.id, { type: 'image', el: img });
            resolve();
          };
          img.onerror = () => resolve();
          img.src = clip.url;
        });
      } else if (clip.type === 'video') {
        await new Promise((resolve) => {
          const vid = document.createElement('video');
          vid.crossOrigin = 'anonymous';
          vid.muted = true;
          vid.playsInline = true;
          vid.preload = 'auto';
          vid.onloadeddata = () => {
            assetMap.set(clip.id, { type: 'video', el: vid });
            resolve();
          };
          vid.onerror = () => resolve();
          vid.src = clip.url;
        });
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
   * 1080x1920 오프스크린 캔버스에 WebGL2 GPU 셰이더 + 키프레임/셰이크 + 마스크 + 자막 1:1 합성
   */
  const drawFrameAtTime = async (ctx, width, height, t, visualClips, textClips, assetMap, gpuContext) => {
    ctx.fillStyle = '#020305';
    ctx.fillRect(0, 0, width, height);

    const activeVisuals = visualClips.filter((c) => t >= (c.start || 0) && t < (c.start || 0) + (c.duration || 3.5));

    for (const clip of activeVisuals) {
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

      ctx.translate(width / 2 + tf.x * 2, height / 2 + tf.y * 2);
      ctx.rotate((tf.rotate * Math.PI) / 180);
      ctx.scale((tf.scale / 100) * (tf.flipH ? -1 : 1), (tf.scale / 100) * (tf.flipV ? -1 : 1));
      ctx.drawImage(drawSource, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }

    // 키네틱 자막 합성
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