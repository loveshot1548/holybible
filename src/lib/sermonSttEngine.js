// src/lib/sermonSttEngine.js
// QT Diary 예배노트 & 목회자 설교 서재 공용 하이브리드 STT 엔진
// - 기본: TinyASR 오프라인 AI (36MB INT4 WebAssembly, Web Worker 싱글톤 캐싱 — 화면 이동해도 재로딩 0초)
// - 보조: 브라우저 내장 Web Speech API (모바일/저사양 기기 안전 350ms 디바운스 재시작)
// - 지원: 실시간 마이크 받아쓰기(16kHz PCM + 음량 미터) + 설교 녹음 파일(MP3/M4A/WAV) 고속 텍스트 변환 + 성경 용어 자동 보정

import { useState, useEffect, useRef, useCallback } from 'react';
import { postProcessSermonStt } from './bibleSttPostProcessor';



const ENGINE_PREF_KEY = 'gtc_sermon_stt_engine_v1';
const TARGET_SAMPLE_RATE = 16000;

// =====================================================================
// 전역 싱글톤 Worker 매니저 (Sermon <-> PastorSermonVault 이동 시 36MB 모델 재로딩 방지)
// =====================================================================
const tinyAsrSingleton = {
  worker: null,
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'missing' | 'error'
  progressPct: 0,
  progressStage: '',
  errorMsg: '',
  listeners: new Set()
};

function notifySingletonListeners(ev) {
  tinyAsrSingleton.listeners.forEach((fn) => {
    try { fn(ev); } catch (_) {}
  });
}

function getOrCreateWorker() {
  if (tinyAsrSingleton.worker) return tinyAsrSingleton.worker;
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;

  const base = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
  const workerUrl = `${base}/tinyasr-worker.js`;
  const w = new Worker(workerUrl);

  w.onmessage = (e) => {
    const msg = e.data || {};
    if (msg.type === 'PROGRESS') {
      tinyAsrSingleton.progressPct = msg.pct || 0;
      tinyAsrSingleton.progressStage = msg.stage || '';
    } else if (msg.type === 'READY') {
      tinyAsrSingleton.status = 'ready';
      tinyAsrSingleton.progressPct = 100;
      tinyAsrSingleton.progressStage = '오프라인 AI 준비 완료';
      tinyAsrSingleton.errorMsg = '';
    } else if (msg.type === 'MODEL_MISSING') {
      tinyAsrSingleton.status = 'missing';
      tinyAsrSingleton.errorMsg = msg.message || 'TinyASR 한국어 모델 파일이 설치되지 않았습니다.';
    } else if (msg.type === 'ERROR') {
      if (tinyAsrSingleton.status === 'loading') tinyAsrSingleton.status = 'error';
      tinyAsrSingleton.errorMsg = msg.message || 'TinyASR 실행 오류';
    }
    notifySingletonListeners(msg);
  };

  w.onerror = (err) => {
    tinyAsrSingleton.status = 'error';
    tinyAsrSingleton.errorMsg = err?.message || 'TinyASR Worker 로드 오류';
    notifySingletonListeners({ type: 'ERROR', message: tinyAsrSingleton.errorMsg });
  };

  tinyAsrSingleton.worker = w;
  return w;
}

export function preloadTinyAsrModel() {
  if (tinyAsrSingleton.status === 'ready' || tinyAsrSingleton.status === 'loading') {
    return Promise.resolve(tinyAsrSingleton.status === 'ready');
  }
  const w = getOrCreateWorker();
  if (!w) return Promise.resolve(false);

  tinyAsrSingleton.status = 'loading';
  tinyAsrSingleton.progressPct = 1;
  tinyAsrSingleton.progressStage = 'TinyASR 엔진 시작 중...';
  notifySingletonListeners({ type: 'PROGRESS', pct: 1, stage: tinyAsrSingleton.progressStage });

  const base = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
  w.postMessage({ type: 'INIT', baseUrl: `${base}/models/tinyasr/` });

  return new Promise((resolve) => {
    const onMsg = (msg) => {
      if (msg.type === 'READY') {
        tinyAsrSingleton.listeners.delete(onMsg);
        resolve(true);
      } else if (msg.type === 'MODEL_MISSING' || msg.type === 'ERROR') {
        tinyAsrSingleton.listeners.delete(onMsg);
        resolve(false);
      }
    };
    tinyAsrSingleton.listeners.add(onMsg);
  });
}

// =====================================================================
// 선형 리샘플링 (브라우저 44.1/48kHz -> TinyASR 표준 16kHz Mono Float32)
// =====================================================================
function downsampleTo16k(float32Input, inputRate) {
  if (!float32Input || !float32Input.length) return new Float32Array(0);
  if (inputRate === TARGET_SAMPLE_RATE) return new Float32Array(float32Input);

  const ratio = inputRate / TARGET_SAMPLE_RATE;
  const outLen = Math.max(1, Math.floor(float32Input.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = float32Input[idx] || 0;
    const s1 = float32Input[Math.min(float32Input.length - 1, idx + 1)] || s0;
    out[i] = s0 + (s1 - s0) * frac;
  }
  return out;
}

async function decodeAudioFileTo16kMono(file) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) throw new Error('이 브라우저는 오디오 디코딩(AudioContext)을 지원하지 않습니다.');

  const ab = await file.arrayBuffer();
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(ab);
    const numCh = decoded.numberOfChannels || 1;
    const len = decoded.length;
    const mono = new Float32Array(len);
    for (let ch = 0; ch < numCh; ch++) {
      const chData = decoded.getChannelData(ch);
      for (let i = 0; i < len; i++) mono[i] += chData[i] / numCh;
    }
    return downsampleTo16k(mono, decoded.sampleRate);
  } finally {
    try { await ctx.close(); } catch (_) {}
  }
}

// =====================================================================
// 메인 하이브리드 STT React 훅 (Sermon.js & PastorSermonVault.js 공용)
// =====================================================================
export function useSermonStt({
  onCommit,
  onReplace,
  onDetectedRef,
  onNotify,
  initialEngine = null
} = {}) {
  const [engineMode, setEngineModeState] = useState(() => {
    if (initialEngine) return initialEngine;
    try {
      return localStorage.getItem(ENGINE_PREF_KEY) || 'tinyasr';
    } catch (_) {
      return 'tinyasr';
    }
  });

  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [audioLevel, setAudioLevel] = useState(0); // 0 ~ 100
  const [detectedRefs, setDetectedRefs] = useState([]);
  const [modelStatus, setModelStatus] = useState(tinyAsrSingleton.status);
  const [loadPct, setLoadPct] = useState(tinyAsrSingleton.progressPct);
  const [loadStage, setLoadStage] = useState(tinyAsrSingleton.progressStage);
  const [fileBusy, setFileBusy] = useState(false);
  const [filePct, setFilePct] = useState(0);

  const onCommitRef = useRef(onCommit);
  const onReplaceRef = useRef(onReplace);
  const onDetectedRefCb = useRef(onDetectedRef);
  const onNotifyRef = useRef(onNotify);
  useEffect(() => { onCommitRef.current = onCommit; }, [onCommit]);
  useEffect(() => { onReplaceRef.current = onReplace; }, [onReplace]);
  useEffect(() => { onDetectedRefCb.current = onDetectedRef; }, [onDetectedRef]);
  useEffect(() => { onNotifyRef.current = onNotify; }, [onNotify]);

  // 활성 마이크/브라우저 세션 레퍼런스
  const browserRecRef = useRef(null);
  const keepBrowserRecRef = useRef(false);
  const browserRestartTimerRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const processorRef = useRef(null);
  const activeRunModeRef = useRef(null); // 'tinyasr' | 'browser' | null

  const setEngineMode = useCallback((next) => {
    setEngineModeState(next);
    try { localStorage.setItem(ENGINE_PREF_KEY, next); } catch (_) {}
  }, []);

  const handleCommittedText = useCallback((rawText, isReplace = false) => {
    const processed = postProcessSermonStt(rawText, { normalizeRefs: true });
    if (!processed.text) return;

    if (processed.detectedRefs.length > 0) {
      setDetectedRefs((prev) => {
        const merged = [...processed.detectedRefs, ...prev.filter((r) => !processed.detectedRefs.includes(r))];
        return merged.slice(0, 8);
      });
      if (typeof onDetectedRefCb.current === 'function') {
        processed.detectedRefs.forEach((r) => onDetectedRefCb.current(r));
      }
    }

    if (isReplace && typeof onReplaceRef.current === 'function') {
      onReplaceRef.current(processed.text, processed.detectedRefs);
    } else if (typeof onCommitRef.current === 'function') {
      onCommitRef.current(processed.text, processed.detectedRefs);
    }
  }, []);

  // 싱글톤 Worker 이벤트 구독
  useEffect(() => {
    const listener = (msg) => {
      setModelStatus(tinyAsrSingleton.status);
      if (msg.type === 'PROGRESS') {
        setLoadPct(msg.pct || 0);
        setLoadStage(msg.stage || '');
      } else if (msg.type === 'READY') {
        setLoadPct(100);
        setLoadStage('오프라인 AI 준비 완료');
      } else if (msg.type === 'PARTIAL' && activeRunModeRef.current === 'tinyasr') {
        const p = postProcessSermonStt(msg.text || '', { normalizeRefs: true });
        setInterimText(p.text);
      } else if (msg.type === 'COMMIT' && activeRunModeRef.current === 'tinyasr') {
        setInterimText('');
        handleCommittedText(msg.text || '', false);
      } else if (msg.type === 'REPLACE' && activeRunModeRef.current === 'tinyasr') {
        setInterimText('');
        handleCommittedText(msg.text || '', true);
      } else if (msg.type === 'FILE_PROGRESS') {
        setFilePct(msg.pct || 0);
      } else if (msg.type === 'FILE_DONE') {
        setFileBusy(false);
        setFilePct(100);
        const raw = String(msg.text || '').trim();
        if (raw) {
          raw.split(/\n{2,}/).forEach((para) => handleCommittedText(para, false));
          onNotifyRef.current?.(`녹음 파일(${msg.fileName || '오디오'}) 받아쓰기 완료!`);
        } else {
          onNotifyRef.current?.('녹음 파일에서 인식된 음성이 없습니다.');
        }
      } else if (msg.type === 'ERROR') {
        setFileBusy(false);
        if (activeRunModeRef.current === 'tinyasr') {
          onNotifyRef.current?.(`TinyASR 오류: ${msg.message}`);
        }
      }
    };
    tinyAsrSingleton.listeners.add(listener);
    return () => { tinyAsrSingleton.listeners.delete(listener); };
  }, [handleCommittedText]);

  const stopAllMicResources = useCallback(() => {
    if (browserRestartTimerRef.current) {
      clearTimeout(browserRestartTimerRef.current);
      browserRestartTimerRef.current = null;
    }
    keepBrowserRecRef.current = false;
    if (browserRecRef.current) {
      try { browserRecRef.current.stop(); } catch (_) {}
      browserRecRef.current = null;
    }
    if (processorRef.current) {
      try { processorRef.current.disconnect(); } catch (_) {}
      processorRef.current = null;
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch (_) {}
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      try { mediaStreamRef.current.getTracks().forEach((tr) => tr.stop()); } catch (_) {}
      mediaStreamRef.current = null;
    }
    if (activeRunModeRef.current === 'tinyasr' && tinyAsrSingleton.worker) {
      try { tinyAsrSingleton.worker.postMessage({ type: 'END_SESSION' }); } catch (_) {}
    }
    activeRunModeRef.current = null;
    setIsRecording(false);
    setInterimText('');
    setAudioLevel(0);
  }, []);

  useEffect(() => () => stopAllMicResources(), [stopAllMicResources]);

  const startBrowserStt = useCallback(() => {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) {
      onNotifyRef.current?.('현재 브라우저에서 음성 인식을 지원하지 않습니다. Chrome/Edge 또는 TinyASR 오프라인 모델을 사용해 주세요.');
      return false;
    }
    try {
      const rec = new SR();
      rec.lang = 'ko-KR';
      rec.continuous = true;
      rec.interimResults = true;
      browserRecRef.current = rec;
      keepBrowserRecRef.current = true;
      activeRunModeRef.current = 'browser';

      rec.onresult = (ev) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = ev.resultIndex; i < ev.results.length; ++i) {
          const transcript = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) finalChunk += `${transcript.trim()} `;
          else interimChunk += transcript;
        }
        if (interimChunk) {
          const p = postProcessSermonStt(interimChunk, { normalizeRefs: true });
          setInterimText(p.text);
          setAudioLevel(55);
        } else {
          setInterimText('');
        }
        if (finalChunk.trim()) {
          handleCommittedText(finalChunk, false);
          setAudioLevel(15);
        }
      };

      rec.onerror = (ev) => {
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          onNotifyRef.current?.('마이크 권한이 차단되어 있습니다. 브라우저 주소창에서 마이크를 허용해 주세요.');
          stopAllMicResources();
        }
      };

      rec.onend = () => {
        if (keepBrowserRecRef.current && browserRecRef.current === rec) {
          // Android/iOS 크래시 방지 350ms 안전 디바운스 재시작
          browserRestartTimerRef.current = setTimeout(() => {
            if (!keepBrowserRecRef.current) return;
            try { rec.start(); } catch (_) { stopAllMicResources(); }
          }, 350);
          return;
        }
        stopAllMicResources();
      };

      rec.start();
      setIsRecording(true);
      return true;
    } catch (_) {
      stopAllMicResources();
      return false;
    }
  }, [handleCommittedText, stopAllMicResources]);

  const startTinyAsrMic = useCallback(async () => {
    const ok = await preloadTinyAsrModel();
    if (!ok) {
      if (tinyAsrSingleton.status === 'missing') {
        onNotifyRef.current?.('TinyASR 모델 미설치 상태 — 브라우저 STT로 자동 전환합니다. (오프라인 AI는 scripts/download_tinyasr_ko.bat 실행)');
      } else {
        onNotifyRef.current?.(`TinyASR 로드 실패(${tinyAsrSingleton.errorMsg || '확인 필요'}) — 브라우저 STT로 자동 전환합니다.`);
      }
      return startBrowserStt();
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onNotifyRef.current?.('마이크 캡처를 지원하지 않는 환경입니다. HTTPS 환경인지 확인해 주세요.');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });
      mediaStreamRef.current = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      const worker = getOrCreateWorker();
      activeRunModeRef.current = 'tinyasr';
      worker.postMessage({ type: 'START_SESSION' });

      processor.onaudioprocess = (ev) => {
        if (activeRunModeRef.current !== 'tinyasr') return;
        const input = ev.inputBuffer.getChannelData(0);
        // RMS 음량 레벨 계산 (0~100)
        let sumSq = 0;
        for (let i = 0; i < input.length; i += 4) sumSq += input[i] * input[i];
        const rms = Math.sqrt(sumSq / (input.length / 4));
        setAudioLevel(Math.min(100, Math.round(rms * 340)));

        const pcm16k = downsampleTo16k(input, ctx.sampleRate);
        worker.postMessage({ type: 'PUSH_AUDIO', pcm: pcm16k }, [pcm16k.buffer]);
      };

      source.connect(processor);
      processor.connect(ctx.destination);
      setIsRecording(true);
      onNotifyRef.current?.('TinyASR 오프라인 AI (36MB) 음성 받아쓰기가 시작되었습니다.');
      return true;
    } catch (err) {
      stopAllMicResources();
      onNotifyRef.current?.(`마이크 연결 실패: ${err?.message || '권한을 확인해 주세요.'}`);
      return false;
    }
  }, [startBrowserStt, stopAllMicResources]);

  const toggleRecording = useCallback(async () => {
    if (isRecording) {
      stopAllMicResources();
      return;
    }
    if (engineMode === 'tinyasr') {
      await startTinyAsrMic();
    } else {
      const started = startBrowserStt();
      if (started) onNotifyRef.current?.('브라우저 기본 음성 받아쓰기가 시작되었습니다.');
    }
  }, [isRecording, engineMode, startTinyAsrMic, startBrowserStt, stopAllMicResources]);

  const transcribeAudioFile = useCallback(async (file) => {
    if (!file) return;
    if (isRecording) stopAllMicResources();
    setFileBusy(true);
    setFilePct(5);
    onNotifyRef.current?.(`"${file.name}" 오디오 디코딩 및 TinyASR 오프라인 변환 시작...`);

    try {
      const ok = await preloadTinyAsrModel();
      if (!ok) {
        setFileBusy(false);
        setFilePct(0);
        onNotifyRef.current?.('녹음 파일 받아쓰기는 TinyASR 로컬 모델이 필요합니다. scripts/download_tinyasr_ko.bat 을 1회 실행해 주세요.');
        return;
      }
      const pcm16k = await decodeAudioFileTo16kMono(file);
      const worker = getOrCreateWorker();
      worker.postMessage(
        { type: 'TRANSCRIBE_FILE', pcm: pcm16k, fileName: file.name },
        [pcm16k.buffer]
      );
    } catch (err) {
      setFileBusy(false);
      setFilePct(0);
      onNotifyRef.current?.(`오디오 파일 디코딩 오류: ${err?.message || '지원 형식을 확인해 주세요.'}`);
    }
  }, [isRecording, stopAllMicResources]);

  return {
    engineMode,
    setEngineMode,
    isRecording,
    interimText,
    audioLevel,
    detectedRefs,
    clearDetectedRefs: () => setDetectedRefs([]),
    modelStatus,
    loadPct,
    loadStage,
    fileBusy,
    filePct,
    toggleRecording,
    stopRecording: stopAllMicResources,
    transcribeAudioFile,
    preloadModel: preloadTinyAsrModel
  };
}
