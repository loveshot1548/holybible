// src/components/layout/DesktopLayout.js (Full Master Code — Auto Silence Cut + Per-Clip PunchZoom Toggle)
import React, { useState, useMemo, useCallback } from 'react';
import { useNLEStore } from '../../store/useNLEStore';
import CinemaCanvas from '../viewer/CinemaCanvas';
import TimelineVirtualizer from '../timeline/TimelineVirtualizer';
import FairlightMixer from '../timeline/FairlightMixer';
import GridSettings from '../inspector/GridSettings';
import ColorWheels from '../inspector/ColorWheels';
import TextAnimator from '../inspector/TextAnimator';
import AudioInspector from '../inspector/AudioInspector';
import CaptionManager from '../inspector/CaptionManager';
import EffectsInspector from '../inspector/EffectsInspector';
import DrawMaskOverlay from '../viewer/DrawMaskOverlay';
import { ProjectSerializer } from '../../engine/ProjectSerializer';
import { BeatSyncEngine } from '../../engine/BeatSyncEngine';

export default function DesktopLayout({
  setActiveScreen,
  mediaPool = [],
  handleFileUpload,
  fileInputRef,
  selectedClip,
  handleAddText,
  applyGraceTemplate,
  setShowPrompter,
  splitClip,
  deleteClip,
  selectedClipId,
  isMagnetic,
  toggleMagnetic,
  updateClip,
  uploadMode,
  setUploadMode,
  reelsFrameMode,
  setReelsFrameMode,
  handleMagicWandAutoEdit,
  handleOpenDuckingModal,
  handleAutoSilenceCut,
  duckingSettings = { enabled: false, reductionDb: -18, attackTimeMs: 120, releaseTimeMs: 350 },
  handleExport,
  undo,
  redo,
  historyIndex,
  handleTogglePlay,
  handleRewindToStart,
  handleAutoSequenceAllClips
}) {
  const {
    playhead,
    setPlayhead,
    isPlaying,
    setIsPlaying,
    projectDuration = 10,
    addClipToTrack,
    addTrack,
    addAdjustmentLayer,
    setKeyframe,
    removeKeyframe,
    entities
  } = useNLEStore();

  const [keyframeEasing, setKeyframeEasing] = useState('easeInOut');
  const [activeInspectorTab, setActiveInspectorTab] = useState('properties');
  const [showMaskEditor, setShowMaskEditor] = useState(false);
  const [mediaFilterType, setMediaFilterType] = useState('all');

  const executeRewind = useCallback(() => {
    if (typeof handleRewindToStart === 'function') handleRewindToStart();
    else {
      setIsPlaying(false);
      setPlayhead(0);
    }
  }, [handleRewindToStart, setIsPlaying, setPlayhead]);

  const executeTogglePlay = useCallback(() => {
    if (typeof handleTogglePlay === 'function') handleTogglePlay();
    else {
      const maxDur = Math.max(1, projectDuration || 10);
      if (!isPlaying && playhead >= maxDur - 0.1) {
        setPlayhead(0);
        setIsPlaying(true);
      } else {
        setIsPlaying(!isPlaying);
      }
    }
  }, [handleTogglePlay, isPlaying, playhead, projectDuration, setIsPlaying, setPlayhead]);

  const stepFrame = useCallback((direction) => {
    const frameTime = 1 / 30;
    const maxDur = Math.max(1, projectDuration || 10);
    const target = direction === 'forward' ? Math.min(maxDur, playhead + frameTime) : Math.max(0, playhead - frameTime);
    setPlayhead(target);
  }, [playhead, projectDuration, setPlayhead]);

  const formatTimecode = (sec) => {
    const s = Math.max(0, sec || 0);
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const remSec = Math.floor(s % 60).toString().padStart(2, '0');
    const frames = Math.floor((s % 1) * 30).toString().padStart(2, '0');
    return `${m}:${remSec}:${frames}`;
  };

  const currentTrackOfSelectedClip = useMemo(() => {
    if (!selectedClipId || !entities?.tracks) return null;
    if (entities.clips?.[selectedClipId]?.trackId) return entities.clips[selectedClipId].trackId;
    for (const [tId, track] of Object.entries(entities.tracks)) {
      if (track?.clipIds?.includes(selectedClipId)) return tId;
    }
    return selectedClip?.type === 'audio' ? 'A1' : selectedClip?.type === 'text' ? 'T1' : 'V1';
  }, [selectedClipId, entities?.tracks, entities?.clips, selectedClip?.type]);

  const availableTracksForClip = useMemo(() => {
    if (!selectedClip) return [];
    if (selectedClip.type === 'audio') return ['A1', 'A2', 'A3'];
    if (selectedClip.type === 'text') return ['T1', 'T2', 'T3'];
    return ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
  }, [selectedClip]);

  const handleMoveClipToTrack = (targetTrackId) => {
    if (!selectedClipId) return;
    const state = useNLEStore.getState();
    const tracks = { ...state.entities.tracks };
    const clips = { ...state.entities.clips };
    const targetClip = clips[selectedClipId];
    if (!targetClip) return;

    if (targetClip.type === 'audio' && !targetTrackId.startsWith('A')) return alert('오디오 클립은 A1~A3 오디오 트랙으로만 이동 가능합니다.');
    if (targetClip.type === 'text' && !targetTrackId.startsWith('T')) return alert('자막 클립은 T1~T3 자막 트랙으로만 이동 가능합니다.');
    if ((targetClip.type === 'video' || targetClip.type === 'image' || targetClip.type === 'adjustment') && !targetTrackId.startsWith('V')) {
      return alert('영상/사진 클립은 V1~V6 비디오 트랙으로만 이동 가능합니다.');
    }

    const sourceTrackId = currentTrackOfSelectedClip;
    if (sourceTrackId === targetTrackId) return;

    if (sourceTrackId && tracks[sourceTrackId]) {
      tracks[sourceTrackId] = {
        ...tracks[sourceTrackId],
        clipIds: tracks[sourceTrackId].clipIds.filter((id) => id !== selectedClipId)
      };
    }

    if (!tracks[targetTrackId]) {
      const isAudio = targetTrackId.startsWith('A');
      const isText = targetTrackId.startsWith('T');
      tracks[targetTrackId] = { id: targetTrackId, type: isAudio ? 'audio' : isText ? 'text' : 'video', name: targetTrackId, clipIds: [] };
    }

    tracks[targetTrackId] = {
      ...tracks[targetTrackId],
      clipIds: [...(tracks[targetTrackId].clipIds || []).filter((id) => id !== selectedClipId), selectedClipId]
    };

    clips[selectedClipId] = { ...targetClip, trackId: targetTrackId };
    useNLEStore.setState({ entities: { ...state.entities, tracks, clips } });
    if (typeof updateClip === 'function') updateClip(selectedClipId, { trackId: targetTrackId });
  };

  const handleAddMediaToTimeline = (mediaItem) => {
    const state = useNLEStore.getState();
    const isAudio = mediaItem.type === 'audio';
    let targetTrack = 'V1';
    let startPos = playhead;
    const itemDuration = mediaItem.duration || 3.5;

    if (isAudio) {
      targetTrack = 'A1';
    } else if (uploadMode === 'stack') {
      const vTracks = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
      let foundEmptyTrack = null;
      for (const tId of vTracks) {
        const trackClips = (state.entities.tracks[tId]?.clipIds || []).map((cId) => state.entities.clips[cId]).filter(Boolean);
        const hasOverlap = trackClips.some((c) => {
          const cStart = c.start || 0;
          const cEnd = cStart + (c.duration || 3.5);
          return startPos < cEnd && startPos + itemDuration > cStart;
        });
        if (!hasOverlap) {
          foundEmptyTrack = tId;
          break;
        }
      }
      targetTrack = foundEmptyTrack || 'V6';
    } else {
      targetTrack = 'V1';
      const clipsOnV1 = (state.entities.tracks['V1']?.clipIds || []).map((id) => state.entities.clips[id]).filter(Boolean);
      if (clipsOnV1.length > 0) {
        const maxEnd = clipsOnV1.reduce((max, c) => Math.max(max, (c.start || 0) + (c.duration || 3.5)), 0);
        if (maxEnd > playhead) startPos = maxEnd;
      }
    }

    if (!state.entities.tracks[targetTrack] && typeof addTrack === 'function') {
      addTrack(isAudio ? 'audio' : 'video');
    }

    addClipToTrack(targetTrack, {
      mediaId: mediaItem.id, url: mediaItem.url, type: mediaItem.type, name: mediaItem.name,
      start: startPos, duration: itemDuration, speed: 1.0, scaling: 'fill', scale: 100,
      positionX: 0, positionY: 0, rotation: 0, opacity: 100,
      transform: { x: 0, y: 0, scale: 100, rotate: 0 },
      crop: { left: 0, right: 0, top: 0, bottom: 0 },
      gridConfig: { mode: 'single', rows: 2, cols: 2, gap: 4 },
      color: { lift: 0, gamma: 100, gain: 100, saturation: 100 },
      animation: 'none', transition: 'none'
    });
  };

  const handleAutoBeatCut = async () => {
    await BeatSyncEngine.analyzeAndAutoSync();
  };

  const handleUpdateTransform = (prop, value) => {
    if (!selectedClipId || !selectedClip) return;
    const curTf = selectedClip.transform || { x: 0, y: 0, scale: 100, rotate: 0 };
    if (prop === 'scale') updateClip(selectedClipId, { scale: value, transform: { ...curTf, scale: value } });
    else if (prop === 'positionX') updateClip(selectedClipId, { positionX: value, transform: { ...curTf, x: value } });
    else if (prop === 'positionY') updateClip(selectedClipId, { positionY: value, transform: { ...curTf, y: value } });
    else if (prop === 'rotation') updateClip(selectedClipId, { rotation: value, transform: { ...curTf, rotate: value } });
    else if (prop === 'opacity') updateClip(selectedClipId, { opacity: value });
  };

  const localTimeOfSelected = selectedClip ? Math.max(0, Number((playhead - (selectedClip.start || 0)).toFixed(2))) : 0;

  const hasKeyframeAtNow = (prop) => {
    const list = selectedClip?.keyframes?.[prop] || [];
    return list.some((k) => Math.abs(k.time - localTimeOfSelected) < 0.05);
  };

  const toggleKeyframeAtNow = (prop, currentVal) => {
    if (!selectedClipId || !selectedClip) return;
    if (hasKeyframeAtNow(prop)) removeKeyframe(selectedClipId, prop, localTimeOfSelected);
    else setKeyframe(selectedClipId, prop, localTimeOfSelected, currentVal, keyframeEasing);
  };

  const filteredMediaPool = useMemo(() => {
    if (!mediaPool) return [];
    if (mediaFilterType === 'all') return mediaPool;
    return mediaPool.filter((m) => m.type === mediaFilterType);
  }, [mediaPool, mediaFilterType]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0B0C0E] text-zinc-100 text-sm font-sans select-none relative">
      {/* 1. 상단 마스터 네비게이션 헤더 (3-Zone DaVinci / SaaS 프로 툴바) */}
      <header className="h-11 px-3 bg-[#111319] border-b border-zinc-800/90 flex items-center justify-between gap-3 shrink-0 z-30">
        {/* [ZONE 1] 브랜드 · 뷰포트 · 업로드 모드 */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => (setActiveScreen ? setActiveScreen('home') : null)}
            title="홈 화면으로 나가기"
            className="w-7 h-7 flex items-center justify-center rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-bold text-xs border border-zinc-800 cursor-pointer shrink-0"
          >
            ✕
          </button>
          <span className="font-mono font-black text-[11.5px] text-zinc-100 tracking-wider shrink-0">
            REELS <span className="text-[#00E5FF]">PRO</span>
          </span>
          <span className="w-px h-3.5 bg-zinc-800 mx-0.5 shrink-0" />

          <div className="flex items-center bg-[#0A0B0F] border border-zinc-800 rounded-md p-0.5 shrink-0">
            <button
              onClick={() => setReelsFrameMode(!reelsFrameMode)}
              className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold cursor-pointer transition-colors ${
                reelsFrameMode ? 'bg-zinc-800 text-[#00E5FF]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="9:16 릴스 세로 프레임 가이드 전환"
            >
              9:16
            </button>
            <span className="w-px h-3 bg-zinc-800 mx-0.5" />
            <button
              onClick={() => setUploadMode('stack')}
              className={`px-2 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer transition-colors ${
                uploadMode === 'stack' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              적층
            </button>
            <button
              onClick={() => setUploadMode('sequence')}
              className={`px-2 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer transition-colors ${
                uploadMode === 'sequence' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              순차
            </button>
          </div>
        </div>

        {/* [ZONE 2] 중앙 디렉터 & 자동화 도구 랙 */}
        <div className="flex items-center gap-1.5 bg-[#0A0B0F] border border-zinc-800 rounded-lg p-0.5 shrink-0">
          <button
            onClick={handleMagicWandAutoEdit}
            className="px-3 py-1 rounded-md bg-[#00E5FF]/15 hover:bg-[#00E5FF]/25 border border-[#00E5FF]/40 text-[#00E5FF] text-[11px] font-bold cursor-pointer transition-colors active:scale-95"
          >
            Auto Edit
          </button>
          <button
            onClick={() => setActiveInspectorTab('grid')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
              activeInspectorTab === 'grid' ? 'bg-zinc-800 text-[#00E5FF] font-bold' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            그리드
          </button>
          {typeof handleAutoSequenceAllClips === 'function' && (
            <button
              onClick={handleAutoSequenceAllClips}
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer transition-colors"
            >
              순차정렬
            </button>
          )}
          <button
            onClick={handleOpenDuckingModal}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors flex items-center gap-1.5 ${
              duckingSettings?.enabled ? 'bg-emerald-500/15 text-emerald-300' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${duckingSettings?.enabled ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
            더킹
          </button>
        </div>

        {/* [ZONE 3] 프로젝트 I/O · 히스토리 · 내보내기 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-[#0A0B0F] border border-zinc-800 rounded-md p-0.5">
            <input type="file" id="import-gtc-desktop" accept=".gtc,application/json" className="hidden" onChange={(e) => { if (e.target.files?.length > 0) ProjectSerializer.importProject(e.target.files[0]); }} />
            <label htmlFor="import-gtc-desktop" className="px-2 py-0.5 hover:bg-zinc-800 text-zinc-300 text-[11px] font-semibold rounded cursor-pointer transition-colors">열기</label>
            <button onClick={() => ProjectSerializer.exportProject()} className="px-2 py-0.5 hover:bg-zinc-800 text-zinc-300 text-[11px] font-semibold rounded cursor-pointer transition-colors">저장</button>
          </div>

          <div className="flex items-center bg-[#0A0B0F] border border-zinc-800 rounded-md p-0.5">
            <button onClick={undo} disabled={historyIndex <= 0} className="w-6 h-6 rounded hover:bg-zinc-800 text-zinc-300 disabled:opacity-30 text-xs font-bold flex items-center justify-center cursor-pointer">↶</button>
            <button onClick={redo} className="w-6 h-6 rounded hover:bg-zinc-800 text-zinc-300 disabled:opacity-30 text-xs font-bold flex items-center justify-center cursor-pointer">↷</button>
          </div>

          <button
            onClick={handleExport}
            className="ml-0.5 px-3.5 py-1.5 rounded-md bg-[#00E5FF] hover:bg-[#1eeaff] text-[#090B0E] font-black text-[11px] tracking-wide shadow-sm active:scale-95 cursor-pointer transition-colors"
          >
            내보내기 (MP4)
          </button>
        </div>
      </header>

      {/* 2. 메인 3단 NLE 작업 영역 */}
      <div className="flex-1 flex overflow-hidden border-b border-white/10">
        {/* [A] 좌측 미디어 풀 */}
        <div className="w-80 bg-[#101217] border-r border-white/10 flex flex-col shrink-0">
          <div className="h-10 border-b border-white/10 flex items-center justify-between px-3.5 bg-[#14161F]">
            <span className="font-bold text-xs text-zinc-200">미디어 풀 ({mediaPool?.length || 0})</span>
            <label className="px-2.5 py-0.5 bg-white/10 hover:bg-white/15 text-white font-bold rounded text-xs cursor-pointer border border-white/10">
              + 가져오기
              <input ref={fileInputRef} type="file" accept="video/*,image/*,audio/*" multiple onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <div className="px-3 py-1.5 bg-[#0D0F14] border-b border-white/5 flex items-center gap-1 text-[11px] font-bold">
            {[{ id: 'all', label: '전체' }, { id: 'video', label: '영상' }, { id: 'image', label: '사진' }, { id: 'audio', label: '음원' }].map((tab) => (
              <button key={tab.id} onClick={() => setMediaFilterType(tab.id)} className={`px-2 py-0.5 rounded cursor-pointer ${mediaFilterType === tab.id ? 'bg-[#00E5FF] text-black font-black' : 'text-zinc-500 hover:text-zinc-200'}`}>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 hide-scrollbar">
            {filteredMediaPool.length === 0 ? (
              <label className="h-48 border-2 border-dashed border-white/10 hover:border-zinc-500 rounded-2xl flex flex-col items-center justify-center text-center p-4 cursor-pointer bg-white/[0.01]">
                <span className="text-xs font-mono text-[#00E5FF] mb-1.5 px-2 py-0.5 rounded bg-[#00E5FF]/10 border border-[#00E5FF]/30">IMPORT MEDIA</span>
                <span className="text-xs font-bold text-zinc-300">미디어 파일 등록</span>
                <span className="text-[11px] text-zinc-500 mt-0.5">영상, 사진, 음악 파일 선택</span>
                <input ref={fileInputRef} type="file" accept="video/*,image/*,audio/*" multiple onChange={handleFileUpload} className="hidden" />
              </label>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {filteredMediaPool.map((m) => (
                  <div key={m.id} onClick={() => handleAddMediaToTimeline(m)} className="group relative aspect-video bg-black rounded-xl overflow-hidden border border-white/10 hover:border-[#00E5FF] cursor-pointer flex flex-col justify-end p-2 shadow-md">
                    {m.type === 'image' && <img src={m.url} className="absolute inset-0 w-full h-full object-cover opacity-80" alt="" />}
                    {m.type === 'video' && <video src={m.url} className="absolute inset-0 w-full h-full object-cover opacity-60" />}
                    <span className="relative z-10 text-[10.5px] font-bold text-white truncate bg-black/75 px-1.5 py-0.5 rounded">{m.name}</span>
                    <span className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-[#00E5FF] text-black font-bold text-[8.5px] px-1 rounded transition-opacity">+추가</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* [B] 중앙 9:16 모니터 뷰어 */}
        <div className="flex-1 bg-[#060709] flex flex-col items-center justify-center p-3 relative overflow-hidden">
          <div className="flex-1 w-full flex items-center justify-center overflow-hidden">
            <div className={`relative flex items-center justify-center h-full transition-all ${reelsFrameMode ? 'aspect-[9/16] border-2 border-[#00E5FF]/40 rounded-2xl overflow-hidden shadow-2xl bg-black my-auto' : 'w-full h-full'}`}>
              <CinemaCanvas />
              {reelsFrameMode && (
                <span className="absolute top-2 left-2.5 bg-black/70 backdrop-blur-md text-[#00E5FF] font-mono text-[9px] px-2 py-0.5 rounded-full border border-white/10 pointer-events-none z-20">
                  REELS 9:16
                </span>
              )}
            </div>
          </div>

          <div className="w-full max-w-lg h-10 bg-[#12141A] border border-white/10 rounded-xl flex items-center justify-between px-4 mt-2.5 shadow-lg select-none shrink-0">
            <span onClick={executeRewind} className="font-mono text-xs font-bold text-white cursor-pointer hover:underline" title="클릭 시 0초로 이동">
              <span className="text-[#00E5FF]">{formatTimecode(playhead)}</span> <span className="text-zinc-600">/</span> <span className="text-zinc-400">{formatTimecode(projectDuration)}</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button onClick={executeRewind} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer">⏮</button>
              <button onClick={() => stepFrame('backward')} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer">◀</button>
              <button onClick={executeTogglePlay} className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center text-xs font-black shadow-md cursor-pointer active:scale-95 mx-0.5">
                {isPlaying ? '❚❚' : '▶'}
              </button>
              <button onClick={() => stepFrame('forward')} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer">▶</button>
              <button onClick={() => setPlayhead(projectDuration)} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer">⏭</button>
            </div>

            <button onClick={toggleMagnetic} className="text-xs font-mono font-bold text-[#00E5FF] cursor-pointer">SNAP {isMagnetic ? 'ON' : 'OFF'}</button>
          </div>
        </div>

        {/* [C] 우측 마스터 인스펙터 패널 */}
        <div className="w-96 bg-[#101217] border-l border-white/10 flex flex-col shrink-0">
          <div className="h-10 border-b border-white/10 grid grid-cols-6 bg-[#14161F] text-[10.5px] font-bold text-zinc-400">
            {[
              { id: 'properties', label: '속성' }, { id: 'grid', label: '그리드' },
              { id: 'color', label: '색보정' }, { id: 'effects', label: '효과' },
              { id: 'captions', label: '자막' }, { id: 'audio', label: '오디오' }
            ].map((tab) => (
              <button key={tab.id} onClick={() => setActiveInspectorTab(tab.id)} className={`flex items-center justify-center cursor-pointer border-b-2 ${activeInspectorTab === tab.id ? 'text-[#00E5FF] border-[#00E5FF] bg-white/5 font-black' : 'border-transparent hover:text-white'}`}>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-3.5 flex-1 overflow-y-auto space-y-3.5 hide-scrollbar">
            {selectedClip && (
              <div className="flex justify-between items-center bg-black/40 p-2.5 rounded-xl border border-white/10">
                <span className="font-bold text-xs text-white truncate max-w-[70%]">{selectedClip.name || selectedClip.content || '선택 에셋'}</span>
                <button onClick={() => deleteClip(selectedClip.id)} className="text-xs text-rose-400 font-bold hover:underline cursor-pointer">삭제</button>
              </div>
            )}

            {selectedClip && (
              <div className="bg-[#151821] p-3 rounded-xl border border-white/10 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-zinc-300">
                    {selectedClip.type === 'audio' ? '오디오 트랙 (A)' : selectedClip.type === 'text' ? '자막 트랙 (T)' : '비디오 트랙 (V)'}
                  </span>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800">현재: {currentTrackOfSelectedClip}</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {availableTracksForClip.map((tId) => (
                    <button key={tId} onClick={() => handleMoveClipToTrack(tId)} className={`flex-1 py-1.5 rounded-lg text-xs font-black cursor-pointer border ${currentTrackOfSelectedClip === tId ? 'bg-[#00E5FF] text-black border-[#00E5FF]' : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/15'}`}>
                      {tId}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeInspectorTab === 'properties' && (
              <div className="space-y-3.5">
                {!selectedClip ? (
                  <div className="py-12 text-center bg-black/40 border border-white/10 rounded-xl p-4">
                    <span className="text-xs font-bold text-zinc-400 block mb-1">선택된 클립 없음</span>
                    <span className="text-[11px] text-zinc-600">타임라인의 클립을 클릭하여 위치, 스케일, 투명도를 조절하세요.</span>
                  </div>
                ) : (
                  <>
                    {(selectedClip.type === 'video' || selectedClip.type === 'image') && (
                      <div className="bg-[#151821] p-3.5 rounded-xl border border-white/10 space-y-3">
                        <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
                          <span className="text-xs font-black text-white">TRANSFORM & KEYFRAME</span>
                          <select value={keyframeEasing} onChange={(e) => setKeyframeEasing(e.target.value)} className="bg-black border border-white/15 rounded px-1.5 py-0.5 text-[10px] font-mono text-[#00E5FF] outline-none cursor-pointer">
                            <option value="linear">Linear</option>
                            <option value="easeIn">Ease In</option>
                            <option value="easeOut">Ease Out</option>
                            <option value="easeInOut">Ease In-Out</option>
                            <option value="spring">Spring</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-zinc-400 font-bold">확대/축소 (Scale)</span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[#00E5FF]">{selectedClip.transform?.scale ?? selectedClip.scale ?? 100}%</span>
                              <button type="button" onClick={() => toggleKeyframeAtNow('scale', selectedClip.transform?.scale ?? selectedClip.scale ?? 100)} className={`text-xs cursor-pointer ${hasKeyframeAtNow('scale') ? 'text-amber-400' : 'text-zinc-600 hover:text-zinc-300'}`}>◆</button>
                            </div>
                          </div>
                          <input type="range" min="10" max="300" step="1" value={selectedClip.transform?.scale ?? selectedClip.scale ?? 100} onChange={(e) => handleUpdateTransform('scale', Number(e.target.value))} className="w-full h-1.5 accent-[#00E5FF] bg-zinc-800 rounded cursor-pointer" />
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div>
                            <div className="flex justify-between items-center mb-0.5">
                              <span className="text-zinc-400">X 위치</span>
                              <button type="button" onClick={() => toggleKeyframeAtNow('x', selectedClip.transform?.x ?? selectedClip.positionX ?? 0)} className={`text-xs cursor-pointer ${hasKeyframeAtNow('x') ? 'text-amber-400' : 'text-zinc-600'}`}>◆</button>
                            </div>
                            <input type="number" value={selectedClip.transform?.x ?? selectedClip.positionX ?? 0} onChange={(e) => handleUpdateTransform('positionX', Number(e.target.value))} className="w-full p-1.5 bg-black border border-white/15 rounded text-white font-mono text-center outline-none" />
                          </div>
                          <div>
                            <div className="flex justify-between items-center mb-0.5">
                              <span className="text-zinc-400">Y 위치</span>
                              <button type="button" onClick={() => toggleKeyframeAtNow('y', selectedClip.transform?.y ?? selectedClip.positionY ?? 0)} className={`text-xs cursor-pointer ${hasKeyframeAtNow('y') ? 'text-amber-400' : 'text-zinc-600'}`}>◆</button>
                            </div>
                            <input type="number" value={selectedClip.transform?.y ?? selectedClip.positionY ?? 0} onChange={(e) => handleUpdateTransform('positionY', Number(e.target.value))} className="w-full p-1.5 bg-black border border-white/15 rounded text-white font-mono text-center outline-none" />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-zinc-400 font-bold">회전 각도 (Rotation)</span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[#00E5FF]">{selectedClip.transform?.rotate ?? selectedClip.rotation ?? 0}°</span>
                              <button type="button" onClick={() => toggleKeyframeAtNow('rotate', selectedClip.transform?.rotate ?? selectedClip.rotation ?? 0)} className={`text-xs cursor-pointer ${hasKeyframeAtNow('rotate') ? 'text-amber-400' : 'text-zinc-600'}`}>◆</button>
                            </div>
                          </div>
                          <input type="range" min="-180" max="180" step="1" value={selectedClip.transform?.rotate ?? selectedClip.rotation ?? 0} onChange={(e) => handleUpdateTransform('rotation', Number(e.target.value))} className="w-full h-1.5 accent-[#00E5FF] bg-zinc-800 rounded cursor-pointer" />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-zinc-400 font-bold">불투명도 (Opacity)</span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[#00E5FF]">{selectedClip.opacity ?? 100}%</span>
                              <button type="button" onClick={() => toggleKeyframeAtNow('opacity', selectedClip.opacity ?? 100)} className={`text-xs cursor-pointer ${hasKeyframeAtNow('opacity') ? 'text-amber-400' : 'text-zinc-600'}`}>◆</button>
                            </div>
                          </div>
                          <input type="range" min="0" max="100" step="1" value={selectedClip.opacity ?? 100} onChange={(e) => handleUpdateTransform('opacity', Number(e.target.value))} className="w-full h-1.5 accent-[#00E5FF] bg-zinc-800 rounded cursor-pointer" />
                        </div>

                        {/* 클립별 다이내믹 펀치 줌 ON/OFF 토글 */}
                        <div className="flex items-center justify-between pt-2 border-t border-white/10">
                          <div>
                            <span className="text-[11px] font-bold text-zinc-200 block">다이내믹 펀치 줌 (3.6초)</span>
                            <span className="text-[9.5px] text-zinc-500">릴스 몰입용 주기적 1.18x 클로즈업</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedClip.dynamicPunchZoom)}
                            onChange={(e) => updateClip(selectedClip.id, { dynamicPunchZoom: e.target.checked })}
                            className="w-4 h-4 accent-[#00E5FF] cursor-pointer"
                          />
                        </div>

                        <button onClick={() => setShowMaskEditor(true)} className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[#00E5FF] font-black text-xs flex items-center justify-center gap-2 cursor-pointer">
                          마스크 펜툴 · 브러시 편집
                        </button>
                      </div>
                    )}
                    {selectedClip.type === 'text' && <TextAnimator clip={selectedClip} />}
                  </>
                )}
              </div>
            )}

            {activeInspectorTab === 'grid' && (selectedClip && (selectedClip.type === 'video' || selectedClip.type === 'image') ? <GridSettings clip={selectedClip} /> : <div className="py-12 text-center text-zinc-500 text-xs bg-black/40 border border-white/10 rounded-xl">그리드 매트릭스를 적용할 영상/사진을 선택하세요.</div>)}
            {activeInspectorTab === 'color' && (selectedClip && (selectedClip.type === 'video' || selectedClip.type === 'image' || selectedClip.type === 'adjustment') ? <ColorWheels clip={selectedClip} /> : <div className="py-12 text-center text-zinc-500 text-xs bg-black/40 border border-white/10 rounded-xl">색보정을 적용할 영상/사진/조정레이어를 선택하세요.</div>)}
            {activeInspectorTab === 'effects' && (selectedClip && (selectedClip.type === 'video' || selectedClip.type === 'image' || selectedClip.type === 'adjustment') ? <EffectsInspector clip={selectedClip} /> : <div className="py-12 text-center text-zinc-500 text-xs bg-black/40 border border-white/10 rounded-xl">이펙트를 적용할 영상/사진을 선택하세요.</div>)}
            {activeInspectorTab === 'captions' && <div className="space-y-4"><CaptionManager />{selectedClip?.type === 'text' && <TextAnimator clip={selectedClip} />}</div>}
            {activeInspectorTab === 'audio' && (selectedClip?.type === 'audio' ? <AudioInspector clip={selectedClip} /> : <div className="py-12 text-center text-zinc-500 text-xs bg-black/40 border border-white/10 rounded-xl">오디오 클립을 선택하여 볼륨 및 페이드 속성을 조절하세요.</div>)}
          </div>
        </div>
      </div>

      {/* 3. 하단 멀티트랙 타임라인 및 툴바 */}
      <div className="h-72 bg-[#0C0D11] flex flex-col shrink-0">
        <div className="h-9 px-3 border-b border-white/10 flex items-center bg-[#111317] gap-2 overflow-x-auto shrink-0">
          <button onClick={splitClip} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white font-bold text-xs cursor-pointer">분할 (B)</button>
          <button onClick={() => deleteClip(selectedClipId)} disabled={!selectedClipId} className="px-2.5 py-1 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 font-bold text-xs cursor-pointer disabled:opacity-30">삭제 (Del)</button>
          <span className="w-px h-3.5 bg-white/10 mx-0.5" />

          {typeof handleAutoSilenceCut === 'function' && (
            <button onClick={handleAutoSilenceCut} className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-300 font-bold text-xs rounded-lg cursor-pointer" title="선택된 영상/오디오의 무음 구간을 자동으로 잘라내고 이어붙입니다">
              무음 자동 컷
            </button>
          )}
          <button onClick={handleAutoBeatCut} className="px-2.5 py-1 bg-amber-950/60 hover:bg-amber-900 border border-amber-600 text-amber-300 font-bold text-xs rounded-lg cursor-pointer">비트 컷팅</button>
          <button onClick={toggleMagnetic} className={`px-2.5 py-1 rounded-lg font-bold text-xs border cursor-pointer ${isMagnetic ? 'bg-[#00E5FF]/20 border-[#00E5FF] text-[#00E5FF]' : 'bg-white/5 border-white/10 text-zinc-400'}`}>자석 {isMagnetic ? 'ON' : 'OFF'}</button>
          <button onClick={handleAddText} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white font-bold text-xs cursor-pointer">+ 자막 / 성경</button>
          <button onClick={() => addAdjustmentLayer(playhead, 5)} className="px-2.5 py-1 rounded-lg bg-purple-950/60 hover:bg-purple-900 border border-purple-500/50 text-purple-300 font-bold text-xs cursor-pointer">+ 조정 레이어</button>
          <span className="w-px h-3.5 bg-white/10 mx-0.5" />
          <button onClick={() => { if (mediaPool?.length > 0) applyGraceTemplate(mediaPool[0]); else alert('미디어를 먼저 등록하세요.'); }} className="px-2.5 py-1 bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-600 text-emerald-300 font-bold text-xs rounded-lg cursor-pointer">기본 템플릿</button>
          <button onClick={() => setShowPrompter(true)} className="px-2.5 py-1 bg-rose-950/60 hover:bg-rose-900 border border-rose-700 text-rose-300 font-bold text-xs rounded-lg cursor-pointer">프롬프터</button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <TimelineVirtualizer />
          <FairlightMixer />
        </div>
      </div>

      {showMaskEditor && selectedClipId && <DrawMaskOverlay clipId={selectedClipId} onClose={() => setShowMaskEditor(false)} />}
    </div>
  );
}