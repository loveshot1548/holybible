// src/components/YoutubeAudioExtractorCard.js
// 무설치 브라우저 내장형: 유튜브 구간 지정 자동 재생 -> 음원(WAV) / 영상(MP4·WebM, 플레이어 영역 자동 크롭) 즉시 저장
import React, { useState, useEffect, useRef, useCallback } from 'react';

// 유튜브 URL에서 11자리 영상 ID 추출
function parseYoutubeId(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|live\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : '';
}

// "01:25.5" 또는 "85" -> 초(seconds) 변환
function parseTimeToSec(str) {
  if (!str) return 0;
  const parts = String(str).trim().split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0];
}

// 초(seconds) -> "01:25.5" 문자열 포맷
function formatSecToTime(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const m = Math.floor(safe / 60);
  const s = (safe % 60).toFixed(1).padStart(4, '0');
  return `${String(m).padStart(2, '0')}:${s}`;
}

// 브라우저가 지원하는 최적의 영상 녹화 포맷(MP4 우선 -> WebM) 선택
function pickBestVideoMimeType() {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' }
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', ext: 'webm' };
}

// WebM 오디오 Blob -> 범용 16-bit PCM WAV Blob 변환 (외부 라이브러리 불필요)
async function convertBlobToWav(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const numFrames = audioBuffer.length;
  const dataSize = numFrames * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset, text) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = [];
  for (let ch = 0; ch < numChannels; ch++) channels.push(audioBuffer.getChannelData(ch));

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  audioCtx.close().catch(() => {});
  return new Blob([buffer], { type: 'audio/wav' });
}

export default function YoutubeAudioExtractorCard({ defaultUrl = '' }) {
  const [extractMode, setExtractMode] = useState('audio'); // 'audio' | 'video'
  const [videoQuality, setVideoQuality] = useState('high'); // 'standard' | 'high'
  const [urlInput, setUrlInput] = useState(defaultUrl);
  const [videoId, setVideoId] = useState(() => parseYoutubeId(defaultUrl));
  const [clipName, setClipName] = useState('등장송_효과음');
  const [startTime, setStartTime] = useState('00:00.0');
  const [endTime, setEndTime] = useState('00:10.0');
  const [currentTime, setCurrentTime] = useState(0);

  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('유튜브 주소를 불러온 뒤 재생하면서 시작/종료 구간을 지정하세요.');
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewType, setPreviewType] = useState('audio'); // 'audio' | 'video'

  const playerWrapperRef = useRef(null);
  const playerContainerRef = useRef(null);
  const playerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const pollTimerRef = useRef(null);

  // YouTube IFrame API 로드 및 플레이어 초기화
  useEffect(() => {
    if (!videoId) return;

    const initPlayer = () => {
      if (!playerContainerRef.current) return;
      if (playerRef.current) {
        playerRef.current.loadVideoById(videoId);
        return;
      }
      playerRef.current = new window.YT.Player(playerContainerRef.current, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: { rel: 0, playsinline: 1, modestbranding: 1 }
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      if (!document.getElementById('yt-iframe-api-script')) {
        const tag = document.createElement('script');
        tag.id = 'yt-iframe-api-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevCallback === 'function') prevCallback();
        initPlayer();
      };
    }
  }, [videoId]);

  // 현재 재생 시간 표시 (0.2초 간격)
  useEffect(() => {
    const t = setInterval(() => {
      if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
        setCurrentTime(playerRef.current.getCurrentTime() || 0);
      }
    }, 200);
    return () => clearInterval(t);
  }, []);

  // 언마운트 시 정리
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((tr) => tr.stop());
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleLoadVideo = (e) => {
    if (e) e.preventDefault();
    const id = parseYoutubeId(urlInput);
    if (!id) {
      setStatusMsg('유효한 유튜브 영상 주소를 입력해 주세요.');
      return;
    }
    setVideoId(id);
    setStatusMsg('영상이 로드되었습니다. 재생하면서 시작/종료 구간을 지정하세요.');
  };

  const handleMarkStart = () => {
    const sec = playerRef.current?.getCurrentTime?.() || 0;
    setStartTime(formatSecToTime(sec));
  };

  const handleMarkEnd = () => {
    const sec = playerRef.current?.getCurrentTime?.() || 0;
    setEndTime(formatSecToTime(sec));
  };

  const stopRecordingCleanly = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (playerRef.current?.pauseVideo) {
      playerRef.current.pauseVideo();
    }
    setIsRecording(false);
  }, []);

  // 지정 구간 자동 재생 -> 캡처 -> 음원(WAV) 또는 영상(MP4/WebM) 저장
  const handleAutoExtractSection = async () => {
    if (isRecording) {
      stopRecordingCleanly();
      return;
    }

    if (!videoId || !playerRef.current) {
      setStatusMsg('먼저 유튜브 영상을 불러와 주세요.');
      return;
    }

    const startSec = parseTimeToSec(startTime);
    const endSec = parseTimeToSec(endTime);
    if (endSec <= startSec) {
      setStatusMsg('종료 시간은 시작 시간보다 뒤여야 합니다.');
      return;
    }

    const isVideoMode = extractMode === 'video';

    try {
      setStatusMsg('브라우저 공유 창에서 [현재 탭] 선택 후 [탭 오디오 공유]를 켜주세요.');
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: isVideoMode
          ? { frameRate: { ideal: 30, max: 60 }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          : true,
        audio: true,
        preferCurrentTab: true
      });

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        stream.getTracks().forEach((tr) => tr.stop());
        setStatusMsg('오디오가 포함되지 않았습니다. [탭 오디오 공유]를 반드시 체크해 주세요.');
        return;
      }

      // ★ 영상 모드일 때 유튜브 플레이어 영역만 자동 크롭 (Chrome/Edge Region Capture)
      if (isVideoMode && window.CropTarget && playerWrapperRef.current) {
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.cropTo === 'function') {
          try {
            const cropTarget = await window.CropTarget.fromElement(playerWrapperRef.current);
            await videoTrack.cropTo(cropTarget);
          } catch (_) {
            // 크롭 미지원 환경에서는 전체 탭 녹화로 안전하게 진행
          }
        }
      }

      streamRef.current = stream;

      let recorder;
      let videoFormat = { mimeType: 'video/webm', ext: 'webm' };

      if (isVideoMode) {
        videoFormat = pickBestVideoMimeType();
        const options = {
          videoBitsPerSecond: videoQuality === 'high' ? 8_000_000 : 4_000_000,
          audioBitsPerSecond: 192_000
        };
        if (videoFormat.mimeType) options.mimeType = videoFormat.mimeType;
        recorder = new MediaRecorder(stream, options);
      } else {
        const audioOnlyStream = new MediaStream(audioTracks);
        recorder = new MediaRecorder(audioOnlyStream, { mimeType: 'audio/webm' });
      }

      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        setIsProcessing(true);
        const safeName = (clipName.trim() || (isVideoMode ? 'video_clip' : 'sound_effect')).replace(
          /[\\/:*?"<>|]/g,
          '_'
        );

        try {
          let finalBlob;
          let finalExt;

          if (isVideoMode) {
            setStatusMsg(`추출된 영상을 ${videoFormat.ext.toUpperCase()} 파일로 저장 중...`);
            finalBlob = new Blob(chunksRef.current, { type: videoFormat.mimeType || 'video/webm' });
            finalExt = videoFormat.ext;
          } else {
            setStatusMsg('추출된 음원을 고음질 WAV 파일로 변환 중...');
            const rawBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
            finalBlob = await convertBlobToWav(rawBlob);
            finalExt = 'wav';
          }

          if (previewUrl) URL.revokeObjectURL(previewUrl);
          const dlUrl = URL.createObjectURL(finalBlob);
          setPreviewUrl(dlUrl);
          setPreviewType(isVideoMode ? 'video' : 'audio');

          const a = document.createElement('a');
          a.href = dlUrl;
          a.download = `${safeName}.${finalExt}`;
          a.click();

          setStatusMsg(`추출 완료: ${safeName}.${finalExt} 파일이 PC에 저장되었습니다.`);
        } catch {
          setStatusMsg('파일 변환 중 오류가 발생했습니다. 녹음 구간이 너무 짧지 않은지 확인해 주세요.');
        } finally {
          setIsProcessing(false);
        }
      };

      mediaRecorderRef.current = recorder;

      // 시작 지점으로 이동 후 재생
      playerRef.current.seekTo(startSec, true);
      playerRef.current.playVideo();
      setIsRecording(true);
      setStatusMsg(
        `${isVideoMode ? '영상 클립' : '음원'} 자동 추출 진행 중 (${startTime} ~ ${endTime})...`
      );

      let started = false;
      const maxWaitMs = (endSec - startSec + 8) * 1000;
      const beginTimestamp = Date.now();

      pollTimerRef.current = setInterval(() => {
        const player = playerRef.current;
        if (!player) return;

        const state = player.getPlayerState?.();
        const cur = player.getCurrentTime?.() || 0;

        if (!started && state === 1 && cur >= startSec - 0.3) {
          started = true;
          recorder.start(100);
        }

        if ((started && cur >= endSec) || Date.now() - beginTimestamp > maxWaitMs) {
          stopRecordingCleanly();
        }
      }, 50);
    } catch {
      setStatusMsg('공유가 취소되었습니다.');
      setIsRecording(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-white/15 rounded-2xl p-4 text-white space-y-3 shadow-xl">
      {/* 헤더 */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <div>
          <span className="text-[10px] font-mono font-bold text-amber-400 block">
            {extractMode === 'video' ? 'VIDEO CLIPPER (MP4 / WEBM)' : 'AUDIO / SFX CLIPPER (WAV)'}
          </span>
          <h3 className="text-sm font-black text-white">유튜브 구간 음원 · 영상 추출기</h3>
        </div>
        <span className="px-2 py-0.5 rounded-lg bg-white/10 text-[11px] font-mono text-sky-300">
          {formatSecToTime(currentTime)}
        </span>
      </div>

      {/* 추출 모드 전환 탭 (음원 WAV / 영상 MP4) */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-black/40 border border-white/10 text-xs font-black gap-1">
        <button
          type="button"
          disabled={isRecording}
          onClick={() => {
            setExtractMode('audio');
            if (clipName === '예배_영상클립') setClipName('등장송_효과음');
          }}
          className={`py-1.5 rounded-lg cursor-pointer transition ${
            extractMode === 'audio' ? 'bg-amber-400 text-stone-950' : 'text-zinc-400 hover:text-white'
          }`}
        >
          음원 추출 (.wav)
        </button>
        <button
          type="button"
          disabled={isRecording}
          onClick={() => {
            setExtractMode('video');
            if (clipName === '등장송_효과음') setClipName('예배_영상클립');
          }}
          className={`py-1.5 rounded-lg cursor-pointer transition ${
            extractMode === 'video' ? 'bg-sky-400 text-stone-950' : 'text-zinc-400 hover:text-white'
          }`}
        >
          영상 추출 (.mp4)
        </button>
      </div>

      {/* 유튜브 주소 입력 & 불러오기 */}
      <form onSubmit={handleLoadVideo} className="flex gap-1.5">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="유튜브 영상 주소(URL) 붙여넣기..."
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white outline-none placeholder:text-zinc-500"
        />
        <button
          type="submit"
          className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-stone-950 text-xs font-black cursor-pointer shrink-0"
        >
          불러오기
        </button>
      </form>

      {/* 유튜브 플레이어 영역 (영상 모드 시 이 영역만 자동 크롭) */}
      <div
        ref={playerWrapperRef}
        className="w-full aspect-video rounded-xl overflow-hidden bg-black border border-white/10 relative"
      >
        {videoId ? (
          <div ref={playerContainerRef} className="w-full h-full" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
            유튜브 주소를 입력하고 [불러오기]를 눌러주세요
          </div>
        )}
      </div>

      {/* 파일명 · 화질(영상 모드) · 시작/종료 구간 지정 */}
      <div className="space-y-2">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={clipName}
            onChange={(e) => setClipName(e.target.value)}
            placeholder={
              extractMode === 'video'
                ? '저장할 영상 파일명 (예: 주일_1분설교)'
                : '저장할 음원 파일명 (예: 담임목사님_등장송)'
            }
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white outline-none placeholder:text-zinc-500"
          />
          {extractMode === 'video' && (
            <select
              value={videoQuality}
              onChange={(e) => setVideoQuality(e.target.value)}
              disabled={isRecording}
              className="px-2.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-bold text-sky-300 outline-none shrink-0 cursor-pointer"
            >
              <option value="high">고화질</option>
              <option value="standard">표준</option>
            </select>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-400 font-bold">시작 (분:초)</span>
              <button
                type="button"
                onClick={handleMarkStart}
                className="text-[10px] font-bold text-amber-300 hover:underline cursor-pointer"
              >
                현재 시간 찍기
              </button>
            </div>
            <input
              type="text"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white outline-none"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-400 font-bold">종료 (분:초)</span>
              <button
                type="button"
                onClick={handleMarkEnd}
                className="text-[10px] font-bold text-emerald-300 hover:underline cursor-pointer"
              >
                현재 시간 찍기
              </button>
            </div>
            <input
              type="text"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white outline-none"
            />
          </div>
        </div>
      </div>

      {/* 추출 실행 버튼 */}
      <button
        type="button"
        onClick={handleAutoExtractSection}
        disabled={isProcessing}
        className={`w-full py-2.5 rounded-xl text-xs font-black cursor-pointer transition ${
          isRecording
            ? 'bg-rose-500 hover:bg-rose-400 text-white animate-pulse'
            : extractMode === 'video'
            ? 'bg-sky-400 hover:bg-sky-300 text-stone-950'
            : 'bg-amber-400 hover:bg-amber-300 text-stone-950'
        } disabled:opacity-50`}
      >
        {isProcessing
          ? extractMode === 'video'
            ? '영상 파일 저장 중...'
            : 'WAV 음원 변환 중...'
          : isRecording
          ? '추출 중... (클릭 시 즉시 정지 및 저장)'
          : extractMode === 'video'
          ? '지정 구간 영상(.mp4) 자동 추출 & PC 저장'
          : '지정 구간 음원(.wav) 자동 추출 & PC 저장'}
      </button>

      {/* 상태 안내 및 미리보기 */}
      {statusMsg && (
        <p className="text-[11px] text-amber-200 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
          {statusMsg}
        </p>
      )}

      {previewUrl && (
        <div className="p-2.5 rounded-xl bg-black/40 border border-emerald-500/30 space-y-1.5">
          <span className="text-[10px] font-bold text-emerald-400 block">
            {previewType === 'video' ? '방금 추출한 영상 미리보기' : '방금 추출한 음원 미리듣기'}
          </span>
          {previewType === 'video' ? (
            <video controls src={previewUrl} className="w-full rounded-lg max-h-56 bg-black" />
          ) : (
            <audio controls src={previewUrl} className="w-full h-8" />
          )}
        </div>
      )}
    </div>
  );
}