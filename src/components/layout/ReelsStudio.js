// src/components/layout/ReelsStudio.js (Pro v2.0 — Real Reels Director · Sequential Grid Builder · Clean Minimal Captions · 0 Forced Clutter)
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useNLEStore } from '../../store/useNLEStore';
import { useExportEngine } from '../../engine/ExportEngine';
import { checkAndFetchScripture } from '../../engine/AutoScripture';
import { applyGraceTemplate } from '../../engine/TemplateMacro';
import { ProjectSerializer } from '../../engine/ProjectSerializer';
import { BeatSyncEngine } from '../../engine/BeatSyncEngine';
import { aiVisionEngine } from '../../engine/AIVisionEngine';
import { storageEngine } from '../../engine/StorageEngine';
import { audioDSP } from '../../engine/AudioDSP';
import Teleprompter from '../viewer/Teleprompter';

import { OpenCapReelsEngine } from '../../engine/OpenCapReelsEngine';
import { BlockbusterDirectorEngine } from '../../engine/BlockbusterDirector';

import DesktopLayout from './DesktopLayout';
import MobileLayout from './MobileLayout';

const SvgVolumeDucking = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.757 3.63 8.25 4.51 8.25H6.75z" />
  </svg>
);
const SvgGridWall = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
  </svg>
);
const SvgText = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
  </svg>
);
const SvgClose = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const SCRIPTURE_PRESETS = [
  { label: '요 3:16', code: '요 3:16' },
  { label: '시 23:1', code: '시 23:1' },
  { label: '빌 4:13', code: '빌 4:13' },
  { label: '롬 8:28', code: '롬 8:28' }
];

// 클린 릴스 미니멀 캡션 스타일 5종 (촌스러운 검정+노랑 두꺼운 외곽선 제거!)
const REELS_CAPTION_STYLES = [
  { id: 'minimal_clean', label: '인스타 클린 1줄 (기본 추천)', desc: '깔끔한 화이트 + 미세 그림자', preset: 'minimal-clean', bg: 'transparent', color: '#FFFFFF' },
  { id: 'frosted_pill', label: '글래스 캡션 바', desc: '반투명 다크 프로스트 1줄 바', preset: 'frosted-pill', bg: 'rgba(10,12,18,0.58)', color: '#FFFFFF' },
  { id: 'cinema_serif', label: '영화 자막 세리프', desc: '감성 브이로그 · 마루부리 명조', preset: 'cinema-subtitle', bg: 'transparent', color: '#FFFDF8' },
  { id: 'kinetic_accent', label: '미니멀 워드 포인트', desc: '말하는 단어만 시안/골드 강조', preset: 'kinetic-word', bg: 'transparent', color: '#00E5FF' },
  { id: 'editorial_title', label: '에디토리얼 스플릿 타이틀', desc: '오프닝용 Write-On 미니 타이틀', preset: 'editorial-split', bg: 'transparent', color: '#FFFFFF' }
];

const STUDIO_FONTS = [
  { id: 'Pretendard, sans-serif', name: '프리텐다드 고딕' },
  { id: 'MaruBuri, serif', name: '마루부리 명조' },
  { id: 'KyoboHandwriting', name: '교보손글씨' },
  { id: 'NanumMyeongjo, serif', name: '나눔명조' },
  { id: 'MYArirangGothic, sans-serif', name: '아리랑 고딕' },
  { id: 'sans-serif', name: '시스템 고딕' }
];

const GRID_LAYOUT_PRESETS = [
  { id: 'single', name: '단일 9:16', desc: '풀스크린 1컷', rows: 1, cols: 1, mode: 'single' },
  { id: 'split-vertical', name: '상/하 2분할', desc: '2행 × 1열', rows: 2, cols: 1, mode: 'matrix' },
  { id: 'split-horizontal', name: '좌/우 2분할', desc: '1행 × 2열', rows: 1, cols: 2, mode: 'matrix' },
  { id: 'split-triple', name: '3단 시네마', desc: '3행 × 1열', rows: 3, cols: 1, mode: 'matrix' },
  { id: 'grid-4', name: '2×2 쿼드', desc: '4분할 릴스', rows: 2, cols: 2, mode: 'matrix' },
  { id: 'grid-9', name: '3×3 할리우드', desc: '9분할 행사 요약', rows: 3, cols: 3, mode: 'matrix' }
];

export default function ReelsStudio({ setActiveScreen = () => {} }) {
  const {
    entities, mediaPool, projectDuration, historyIndex, selectedClipId,
    addMedia, addClipToTrack, updateClip, deleteClip, undo, redo,
    isMagnetic, toggleMagnetic, playhead, setPlayhead, isPlaying, setIsPlaying,
    getAvailableTrackId, selectClip
  } = useNLEStore();

  const { isLoaded, exportProgress, statusText, renderProject } = useExportEngine();
  const [showPrompter, setShowPrompter] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [uploadMode, setUploadMode] = useState('sequence');
  const [reelsFrameMode, setReelsFrameMode] = useState(true);

  const [showMagicModal, setShowMagicModal] = useState(false);
  const [showDuckingModal, setShowDuckingModal] = useState(false);
  const [showGridWallModal, setShowGridWallModal] = useState(false);
  const [showCaptionModal, setShowCaptionModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportOptions, setExportOptions] = useState({ width: 1080, height: 1920, fps: 30 });

  // 핵심: Auto Edit 자막 소스 기본값을 'none' (순수 영상 연출 · 강제 QT/성경 OFF)로 설정!
  const [magicSourceMode, setMagicSourceMode] = useState('none');
  const [magicCustomTitle, setMagicCustomTitle] = useState('');
  const [magicIncludeSfx, setMagicIncludeSfx] = useState(true);

  // 순차 그리드 스튜디오 상세 설정 상태
  const [activeGridWallLayout, setActiveGridWallLayout] = useState('grid-9');
  const [gridSequentialPlay, setGridSequentialPlay] = useState(true);
  const [gridPattern, setGridPattern] = useState('wave'); // 'wave' | 'ltr' | 'center' | 'random'
  const [gridEntranceFx, setGridEntranceFx] = useState('punch_in'); // 'punch_in' | 'slide_up' | 'fade'
  const [gridStagger, setGridStagger] = useState(0.14);
  const [gridGap, setGridGap] = useState(4);
  const [gridRadius, setGridRadius] = useState(8);
  const [gridGlobalPush, setGridGlobalPush] = useState(true);

  const [toastMessage, setToastMessage] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showToast = useCallback((msg, duration = 2400) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(null), duration);
  }, []);

  // 클린 캡션 스튜디오 상태
  const [captionInput, setCaptionInput] = useState('');
  const [captionStylePreset, setCaptionStylePreset] = useState('minimal_clean');
  const [captionFontFamily, setCaptionFontFamily] = useState('Pretendard, sans-serif');
  const [captionPosition, setCaptionPosition] = useState('bottom'); // 'top' | 'center' | 'bottom'
  const [captionFontSize, setCaptionFontSize] = useState(15);
  const [captionDuration, setCaptionDuration] = useState(3.0);
  const [isFetchingScripture, setIsFetchingScripture] = useState(false);
  const [showScriptureHelpers, setShowScriptureHelpers] = useState(false);

  const fileInputRef = useRef(null);

  const [duckingSettings, setDuckingSettings] = useState({
    enabled: true,
    reductionDb: -18,
    attackTimeMs: 120,
    releaseTimeMs: 350,
    triggerTracks: ['V1', 'A1'],
    targetTracks: ['A2']
  });

  useEffect(() => {
    const checkResolution = () => setIsMobile(window.innerWidth < 820);
    checkResolution();
    window.addEventListener('resize', checkResolution);
    return () => window.removeEventListener('resize', checkResolution);
  }, []);

  useEffect(() => {
    const allClips = Object.values(entities?.clips || {});
    if (allClips.length > 0) {
      const maxEndTime = allClips.reduce((max, c) => Math.max(max, (c.start || 0) + (c.duration || 0)), 0);
      const roundedMax = Math.max(3.5, Math.ceil(maxEndTime * 10) / 10);
      const curDur = projectDuration || 10;
      if (roundedMax > 0 && Math.abs(roundedMax - curDur) > 0.2) {
        useNLEStore.setState({ projectDuration: roundedMax });
      }
    }
  }, [entities?.clips, projectDuration]);

  const moveClipToTrack = useCallback((clipId, targetTrackId) => {
    const state = useNLEStore.getState();
    const currentTracks = { ...state.entities.tracks };
    const currentClips = { ...state.entities.clips };
    const targetClip = currentClips[clipId];
    if (!targetClip) return;

    const clipType = targetClip.type;
    if (clipType === 'audio' && !targetTrackId.startsWith('A')) return showToast('오디오 클립은 A1~A3 트랙으로만 이동 가능합니다.');
    if (clipType === 'text' && !targetTrackId.startsWith('T')) return showToast('자막 클립은 T1~T3 트랙으로만 이동 가능합니다.');
    if ((clipType === 'video' || clipType === 'image' || clipType === 'adjustment') && !targetTrackId.startsWith('V')) {
      return showToast('미디어 클립은 V1~V6 트랙으로만 이동 가능합니다.');
    }

    let sourceTrackId = targetClip.trackId || null;
    if (!sourceTrackId) {
      for (const [tId, track] of Object.entries(currentTracks)) {
        if (track?.clipIds?.includes(clipId)) { sourceTrackId = tId; break; }
      }
    }
    if (sourceTrackId === targetTrackId) return;

    if (sourceTrackId && currentTracks[sourceTrackId]) {
      currentTracks[sourceTrackId] = {
        ...currentTracks[sourceTrackId],
        clipIds: currentTracks[sourceTrackId].clipIds.filter((id) => id !== clipId)
      };
    }

    if (!currentTracks[targetTrackId]) {
      const isAudio = targetTrackId.startsWith('A');
      const isText = targetTrackId.startsWith('T');
      currentTracks[targetTrackId] = { id: targetTrackId, type: isAudio ? 'audio' : isText ? 'text' : 'video', name: targetTrackId, clipIds: [] };
    }

    currentTracks[targetTrackId] = {
      ...currentTracks[targetTrackId],
      clipIds: [...(currentTracks[targetTrackId].clipIds || []).filter((id) => id !== clipId), clipId]
    };

    currentClips[clipId] = { ...targetClip, trackId: targetTrackId };
    useNLEStore.setState({ entities: { ...state.entities, tracks: currentTracks, clips: currentClips } });
    if (typeof updateClip === 'function') updateClip(clipId, { trackId: targetTrackId });
    showToast(`클립이 ${targetTrackId} 트랙으로 이동되었습니다.`);
  }, [updateClip, showToast]);

  const handleSmartSplit = useCallback(() => {
    const allClips = Object.values(entities?.clips || {});
    let targetClip = selectedClipId ? entities.clips[selectedClipId] : null;
    if (!targetClip) targetClip = allClips.find((c) => playhead > c.start && playhead < c.start + c.duration);
    if (!targetClip) return showToast('분할할 위치의 클립을 선택하거나 재생 바늘을 클립 위로 옮기세요.');
    if (playhead <= targetClip.start || playhead >= targetClip.start + targetClip.duration) {
      return showToast('클립의 재생 범위 내부에서만 분할할 수 있습니다.');
    }

    const firstDuration = Number((playhead - targetClip.start).toFixed(3));
    const secondDuration = Number((targetClip.duration - firstDuration).toFixed(3));
    const secondClipId = `clip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    updateClip(targetClip.id, { duration: firstDuration });
    const trackId =
      targetClip.trackId ||
      Object.keys(entities.tracks).find((tId) => entities.tracks[tId]?.clipIds?.includes(targetClip.id)) ||
      (targetClip.type === 'audio' ? 'A1' : targetClip.type === 'text' ? 'T1' : 'V1');

    addClipToTrack(trackId, {
      ...targetClip,
      id: secondClipId,
      start: playhead,
      duration: secondDuration,
      trackId,
      inPoint: (targetClip.inPoint || targetClip.mediaOffset || 0) + firstDuration,
      mediaOffset: (targetClip.inPoint || targetClip.mediaOffset || 0) + firstDuration
    });

    selectClip(secondClipId);
    showToast('클립이 분할되었습니다.');
  }, [entities.clips, entities.tracks, playhead, selectedClipId, updateClip, addClipToTrack, selectClip, showToast]);

  const handleTogglePlay = useCallback(() => {
    const state = useNLEStore.getState();
    const maxDur = Math.max(1, state.projectDuration || 10);
    if (!state.isPlaying && state.playhead >= maxDur - 0.1) {
      setPlayhead(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying(!state.isPlaying);
  }, [setIsPlaying, setPlayhead]);

  const handleRewindToStart = useCallback(() => {
    setIsPlaying(false);
    setPlayhead(0);
    showToast('00:00:00 시작점으로 이동했습니다.');
  }, [setIsPlaying, setPlayhead, showToast]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable;
      const isModalOpen = showMagicModal || showDuckingModal || showGridWallModal || showCaptionModal || showExportModal;
      if (isInput || isModalOpen) return;

      const state = useNLEStore.getState();
      const key = e.key.toLowerCase();

      if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); handleTogglePlay(); return; }
      if (key === 'k') { e.preventDefault(); setIsPlaying(false); state.setPlaybackRate(1.0); return; }
      if (key === 'l') {
        e.preventDefault();
        const nextRate = !state.isPlaying || state.playbackRate < 0 ? 1.0 : Math.min(4.0, state.playbackRate * 2);
        state.setPlaybackRate(nextRate); setIsPlaying(true); showToast(`▶ ${nextRate}x 재생`); return;
      }
      if (key === 'j') {
        e.preventDefault();
        const nextRate = !state.isPlaying || state.playbackRate > 0 ? -1.0 : Math.max(-4.0, state.playbackRate * 2);
        state.setPlaybackRate(nextRate); setIsPlaying(true); showToast(`◀ ${Math.abs(nextRate)}x 역재생`); return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const step = e.shiftKey ? 10 / 30 : 1 / 30;
        const nextHead = e.key === 'ArrowRight'
          ? Math.min(state.projectDuration || 10, state.playhead + step)
          : Math.max(0, state.playhead - step);
        setIsPlaying(false); setPlayhead(Number(nextHead.toFixed(3))); return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedClipId) { e.preventDefault(); deleteClip(state.selectedClipId); showToast('클립이 삭제되었습니다.'); }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 's') { e.preventDefault(); ProjectSerializer.exportProject(); showToast('프로젝트가 저장되었습니다.'); return; }
      if ((e.ctrlKey || e.metaKey) && key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if ((e.ctrlKey || e.metaKey) && key === 'y') { e.preventDefault(); redo(); return; }
      if (key === 'b') { e.preventDefault(); handleSmartSplit(); }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteClip, undo, redo, handleSmartSplit, handleTogglePlay, setIsPlaying, setPlayhead, showMagicModal, showDuckingModal, showGridWallModal, showCaptionModal, showExportModal, showToast]);

  const selectedClip = selectedClipId ? entities.clips[selectedClipId] : null;

  const handleFileUpload = useCallback(async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    let currentVIndex = 1;
    const currentClips = Object.values(entities?.clips || {});
    const hasVisualClips = currentClips.some((c) => c.type === 'video' || c.type === 'image');

    let sequenceCursor = hasVisualClips ? playhead : 0;
    if (hasVisualClips && playhead >= (projectDuration || 10) - 0.2) {
      sequenceCursor = currentClips.reduce((max, c) => Math.max(max, (c.start || 0) + (c.duration || 0)), 0);
    }

    const state = useNLEStore.getState();
    const updatedTracks = JSON.parse(JSON.stringify(state.entities.tracks || {}));
    const updatedClips = { ...(state.entities.clips || {}) };

    showToast(`미디어 ${files.length}개 불러오는 중...`);

    for (const f of files) {
      const isVideo = f.type.startsWith('video');
      const isAudio = f.type.startsWith('audio');
      const type = isVideo ? 'video' : isAudio ? 'audio' : 'image';
      const mediaId = `media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const clipId = `clip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      let savedResult;
      try {
        savedResult = await storageEngine.saveMedia(f, mediaId);
      } catch (_) {
        savedResult = { url: URL.createObjectURL(f), duration: type === 'image' ? 2.2 : 4.5, type, name: f.name };
      }

      const fileUrl = savedResult.url;
      const measuredDuration = savedResult.duration || (type === 'image' ? 2.2 : 4.5);

      addMedia([{ id: mediaId, file: f, url: fileUrl, name: f.name, type, duration: measuredDuration }]);

      if (type !== 'audio') {
        const trackId = uploadMode === 'stack' ? `V${currentVIndex}` : 'V1';
        if (!updatedTracks[trackId]) updatedTracks[trackId] = { id: trackId, name: trackId, type: 'video', clipIds: [] };
        if (!updatedTracks[trackId].clipIds) updatedTracks[trackId].clipIds = [];

        const startPos = uploadMode === 'stack' ? playhead : sequenceCursor;

        updatedTracks[trackId].clipIds.push(clipId);
        updatedClips[clipId] = {
          id: clipId, mediaId, url: fileUrl, type, name: f.name,
          start: startPos, duration: measuredDuration, inPoint: 0, mediaOffset: 0,
          speed: 1.0, scaling: 'fill', scale: 100, positionX: 0, positionY: 0, opacity: 100,
          transform: { x: 0, y: 0, scale: 100, rotate: 0 },
          crop: { left: 0, right: 0, top: 0, bottom: 0 },
          gridConfig: { mode: 'single', rows: 1, cols: 1, gap: 0 },
          color: { lift: 0, gamma: 100, gain: 100, saturation: 100, temperature: 6500, tint: 0 },
          animation: 'none', transition: 'dissolveCross', transitionDuration: 0.3, trackId
        };

        if (uploadMode === 'stack') currentVIndex = (currentVIndex % 4) + 1;
        else sequenceCursor += measuredDuration;
      } else {
        const trackId = 'A2';
        if (!updatedTracks[trackId]) updatedTracks[trackId] = { id: trackId, name: trackId, type: 'audio', clipIds: [] };
        if (!updatedTracks[trackId].clipIds) updatedTracks[trackId].clipIds = [];

        updatedTracks[trackId].clipIds.push(clipId);
        updatedClips[clipId] = {
          id: clipId, mediaId, url: fileUrl, type: 'audio', name: f.name,
          start: 0, duration: measuredDuration, inPoint: 0, mediaOffset: 0, volume: 85, trackId
        };
      }
    }

    useNLEStore.setState({ entities: { ...state.entities, tracks: updatedTracks, clips: updatedClips } });
    setPlayhead(0);
    setIsPlaying(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast(`미디어 ${files.length}개 등록 완료 (V1/A2 배치)`);
  }, [addMedia, entities, playhead, projectDuration, uploadMode, setPlayhead, setIsPlaying, showToast]);

  // 1클릭 모든 자막 제거 (클린 무자막 영상 복구)
  const handleClearAllCaptions = useCallback(() => {
    const state = useNLEStore.getState();
    const nextTracks = JSON.parse(JSON.stringify(state.entities.tracks || {}));
    const nextClips = { ...(state.entities.clips || {}) };
    let removed = 0;
    Object.values(nextClips).forEach((c) => {
      if (c.type === 'text') {
        delete nextClips[c.id];
        removed += 1;
      }
    });
    ['T1', 'T2', 'T3'].forEach((tId) => {
      if (nextTracks[tId]) nextTracks[tId].clipIds = [];
    });
    useNLEStore.setState({ entities: { ...state.entities, tracks: nextTracks, clips: nextClips } });
    showToast(removed > 0 ? `자막 클립 ${removed}개를 모두 정리했습니다.` : '정리할 자막이 없습니다.');
  }, [showToast]);

  const handleAutoSequenceAllClips = useCallback(() => {
    const state = useNLEStore.getState();
    const clips = Object.values(state.entities.clips || {}).filter((c) => c.type === 'video' || c.type === 'image');
    if (clips.length === 0) return showToast('정렬할 사진이나 영상이 없습니다.');

    const sortedClips = [...clips].sort((a, b) => ((a.start || 0) !== (b.start || 0) ? (a.start || 0) - (b.start || 0) : (a.id || '').localeCompare(b.id || '')));
    const transitions = ['zoomBlur', 'dissolveCross', 'filmBurn'];
    let cursor = 0;
    sortedClips.forEach((c, idx) => {
      const clipDur = Math.min(c.duration || 2.0, 2.5);
      updateClip(c.id, {
        start: Number(cursor.toFixed(2)),
        duration: Number(clipDur.toFixed(2)),
        trackId: 'V1',
        scaling: 'fill',
        scale: 100,
        positionX: 0,
        positionY: 0,
        gridConfig: { mode: 'single', rows: 1, cols: 1, gap: 0 },
        transform: { x: 0, y: 0, scale: 100, rotate: 0 },
        animation: idx % 2 === 0 ? 'zoomIn' : 'zoomOut',
        transition: idx === 0 ? 'fade' : transitions[idx % transitions.length],
        transitionDuration: 0.3
      });
      cursor += clipDur;
    });

    useNLEStore.setState({ projectDuration: Math.max(cursor, 3.5), playhead: 0, isPlaying: false });
    showToast(`클립 ${sortedClips.length}개 순차 정렬 + 전환 이펙트 적용 완료`);
  }, [updateClip, showToast]);

  // 순차 그리드 & 멀티 분할 적용 (현재 클립 적용 또는 그리드 시퀀스 적용)
  const applyVideoWallLayout = useCallback((modeOverride = null) => {
    const mode = modeOverride || activeGridWallLayout;
    setActiveGridWallLayout(mode);
    const state = useNLEStore.getState();
    const allVisuals = Object.values(state.entities.clips || {}).filter((c) => c.type === 'video' || c.type === 'image');
    const poolVisuals = allVisuals.length > 0 ? allVisuals : (state.mediaPool || []).filter((m) => m.type === 'video' || m.type === 'image');
    if (poolVisuals.length === 0) return showToast('배치할 영상이나 사진을 먼저 등록해 주세요.');

    const presetMeta = GRID_LAYOUT_PRESETS.find((g) => g.id === mode) || GRID_LAYOUT_PRESETS[4];
    const targetClipId = state.selectedClipId && state.entities.clips[state.selectedClipId]?.type !== 'text'
      ? state.selectedClipId
      : allVisuals[0]?.id;
    if (!targetClipId) return;

    const rows = presetMeta.rows;
    const cols = presetMeta.cols;
    const totalSlots = rows * cols;
    const cellMedia = {};
    for (let i = 0; i < totalSlots; i++) {
      cellMedia[i] = poolVisuals[i % poolVisuals.length]?.url || poolVisuals[0]?.url;
    }

    const gridConfig =
      presetMeta.mode === 'single'
        ? { mode: 'single', rows: 1, cols: 1, gap: 0 }
        : {
            mode: 'matrix',
            rows,
            cols,
            topologyPreset: rows === 3 && cols === 3 ? '3x3_hollywood' : rows === 2 && cols === 2 ? '2x2_quad' : mode,
            gap: gridGap,
            outerMargin: gridGap > 0 ? Math.min(10, gridGap + 2) : 0,
            cellRadius: gridRadius,
            borderWidth: 0,
            borderColor: '#FFFFFF',
            canvasBgColor: '#050608',
            sequentialPlay: gridSequentialPlay,
            sequencePattern: gridPattern,
            staggerDelay: Number(gridStagger) || 0.14,
            motionDuration: 0.38,
            entranceFx: gridEntranceFx,
            dimInactiveSlots: false,
            globalPushIn: gridGlobalPush,
            globalPushSpeed: 6,
            cellMedia
          };

    const minDur = presetMeta.mode === 'matrix' && gridSequentialPlay
      ? Math.max(2.6, Number((totalSlots * (Number(gridStagger) || 0.14) + 1.0).toFixed(2)))
      : undefined;

    updateClip(targetClipId, {
      gridConfig,
      ...(minDur ? { duration: Math.max(state.entities.clips[targetClipId]?.duration || 0, minDur) } : {}),
      scaling: 'fill',
      scale: 100,
      positionX: 0,
      positionY: 0,
      transform: { x: 0, y: 0, scale: 100, rotate: 0 },
      crop: { left: 0, right: 0, top: 0, bottom: 0 }
    });

    setShowGridWallModal(false);
    setPlayhead(state.entities.clips[targetClipId]?.start || 0);
    setIsPlaying(true);
    showToast(`${presetMeta.name}${gridSequentialPlay && presetMeta.mode === 'matrix' ? ' (순차 팝인)' : ''} 적용 완료`);
  }, [activeGridWallLayout, gridGap, gridRadius, gridSequentialPlay, gridPattern, gridStagger, gridEntranceFx, gridGlobalPush, updateClip, setPlayhead, setIsPlaying, showToast]);

  const runMagicAction = useCallback(async (actionType, stylePresetKey = 'SEQ_GRID_3X3', chosenSource = magicSourceMode) => {
    const allClips = Object.values(entities?.clips || {});
    if (allClips.length === 0 && (mediaPool?.length || 0) === 0) return showToast('편집할 영상이나 사진을 먼저 등록해 주세요.');

    if (actionType === 'all' || actionType === 'blockbuster') {
      setShowMagicModal(false);
      showToast('프로 릴스 시퀀스 구성 중...');
      try {
        const result = await BlockbusterDirectorEngine.directBlockbusterReels({
          stylePreset: stylePresetKey,
          sourceMode: chosenSource,
          customHookTitle: chosenSource === 'custom' ? magicCustomTitle : '',
          scriptureQuery: captionInput.trim(),
          includeSfx: magicIncludeSfx,
          onProgress: (_pct, msg) => showToast(msg)
        });
        showToast(`[${result.badge || '자동편집'}] 완료 (${result.clipsCount}컷)`);
      } catch (err) {
        showToast('연출 오류: ' + err.message);
      }
      return;
    }

    if (actionType === 'reframe') {
      await aiVisionEngine.autoReframeAllClips();
      showToast('9:16 피사체 중심 오토 리프레이밍 완료');
    } else if (actionType === 'beat') {
      await BeatSyncEngine.analyzeAndAutoSync();
      showToast('비트 싱크 컷 정렬 완료');
    } else if (actionType === 'grade') {
      allClips.filter((c) => c.type === 'video' || c.type === 'image').forEach((c) => {
        updateClip(c.id, { filterPreset: 'tealAndOrange', lutMode: 1, filmGrain: 10, color: { lift: -3, gamma: 106, gain: 112, saturation: 118, temperature: 6100, tint: 2 } });
      });
      showToast('시네마틱 컬러 그레이딩 적용 완료');
    }
    setShowMagicModal(false);
  }, [entities?.clips, mediaPool, captionInput, magicSourceMode, magicCustomTitle, magicIncludeSfx, updateClip, showToast]);

  const handleAutoSilenceCut = useCallback(async () => {
    const state = useNLEStore.getState();
    const targetClip =
      (state.selectedClipId && state.entities?.clips?.[state.selectedClipId]) ||
      Object.values(state.entities?.clips || {}).find((c) => c.type === 'video' || c.type === 'audio');

    if (!targetClip || !targetClip.url) return showToast('무음을 제거할 영상 또는 오디오 클립을 선택하세요.');

    showToast('오디오 파형 분석 및 무음 구간 컷팅 중...');
    const res = await OpenCapReelsEngine.autoCutSilenceFromClip(targetClip.id);
    if (res.silencesRemoved > 0) showToast(`무음 ${res.silencesRemoved}구간 제거 완료 (${res.savedSeconds}초 단축)`);
    else showToast('제거할 무음 구간이 감지되지 않았습니다.');
  }, [showToast]);

  const handleExecuteOpenCapViralReel = useCallback(async () => {
    const allClips = Object.values(entities?.clips || {});
    const videoClips = allClips.filter((c) => c.type === 'video' || c.type === 'image');
    if (videoClips.length === 0 && (mediaPool?.length || 0) === 0) return showToast('편집할 영상이나 사진을 먼저 등록해 주세요.');

    setShowMagicModal(false);
    showToast('순차 그리드 + 비트 컷 릴스 생성 중...');
    try {
      await BlockbusterDirectorEngine.directBlockbusterReels({
        stylePreset: 'SEQ_GRID_3X3',
        sourceMode: magicSourceMode,
        customHookTitle: magicSourceMode === 'custom' ? magicCustomTitle : '',
        includeSfx: magicIncludeSfx,
        onProgress: (_pct, msg) => showToast(msg)
      });
      showToast('순차 그리드 릴스 시퀀스 완성!');
    } catch (err) {
      showToast('생성 오류: ' + err.message);
    }
  }, [entities?.clips, mediaPool, magicSourceMode, magicCustomTitle, magicIncludeSfx, showToast]);

  const handleApplyDuckingSettings = () => {
    const state = useNLEStore.getState();
    const a2Track = state.entities.tracks['A2'];
    if (a2Track?.clipIds) {
      a2Track.clipIds.forEach((cId) => {
        updateClip(cId, {
          autoDucking: duckingSettings.enabled,
          duckingAmount: duckingSettings.reductionDb,
          duckingAttack: duckingSettings.attackTimeMs,
          duckingRelease: duckingSettings.releaseTimeMs
        });
      });
    }
    if (typeof audioDSP?.setDucking === 'function') audioDSP.setDucking(duckingSettings.enabled, 'A2', duckingSettings.reductionDb);
    setShowDuckingModal(false);
    showToast('오디오 더킹 DSP 설정이 적용되었습니다.');
  };

  const handleExport = useCallback(() => {
    if (!isLoaded) return showToast('렌더링 엔진 로딩 중입니다. 잠시 후 시도하세요.');
    setShowExportModal(true);
  }, [isLoaded, showToast]);

  const handleConfirmExport = useCallback(() => {
    setShowExportModal(false);
    const targetElement = document.querySelector('canvas') || document.querySelector('[data-cinema-viewport]') || document.querySelector('video');
    renderProject(targetElement, null, projectDuration, exportOptions);
  }, [projectDuration, renderProject, exportOptions]);

  const handleAddText = useCallback(() => setShowCaptionModal(true), []);

  const handleConfirmAddCaption = async () => {
    if (!captionInput.trim()) return showToast('자막 문구를 입력해 주세요.');
    setIsFetchingScripture(true);
    try {
      let processedText = captionInput.trim();
      // 사용자가 성경 구절 단축어(예: 시 23:1)를 직접 적은 경우에만 본문 조회
      if (/^[가-힣]{1,6}\s*\d+:\d+/.test(processedText)) {
        const fetched = await checkAndFetchScripture(processedText, { formatReels: false });
        if (fetched) processedText = String(fetched).replace(/\[[^\]]+\]/g, '').trim();
      }

      const targetTrackId = getAvailableTrackId('text', playhead, captionDuration) || 'T1';
      const selectedStyle = REELS_CAPTION_STYLES.find((s) => s.id === captionStylePreset) || REELS_CAPTION_STYLES[0];
      const dur = Number(captionDuration) || 3.0;
      const wordTokens = OpenCapReelsEngine.generateWordTokensFromSentence(processedText, playhead, dur);
      const yOffset = captionPosition === 'top' ? -150 : captionPosition === 'center' ? 0 : 145;

      addClipToTrack(targetTrackId, {
        content: processedText,
        type: 'text',
        start: playhead,
        duration: dur,
        trackId: targetTrackId,
        _wordTokens: wordTokens,
        style: {
          fontSize: Number(captionFontSize) || 15,
          preset: selectedStyle.preset || 'minimal-clean',
          fontFamily: captionFontFamily || 'Pretendard, sans-serif',
          color: selectedStyle.color,
          strokeWidth: 0,
          strokeColor: 'transparent',
          backgroundColor: selectedStyle.bg,
          align: 'center',
          lineHeight: 1.35
        },
        transform: { x: 0, y: yOffset, scale: 100, rotate: 0 },
        animation: 'fade',
        animationOut: 'fade'
      });

      setCaptionInput('');
      setShowCaptionModal(false);
      showToast('미니멀 자막이 세이프존에 배치되었습니다.');
    } catch (e) {
      showToast('자막 생성 실패: ' + e.message);
    } finally {
      setIsFetchingScripture(false);
    }
  };

  const commonProps = useMemo(() => ({
    setActiveScreen, mediaPool, handleFileUpload, fileInputRef, selectedClip, handleAddText,
    applyGraceTemplate, setShowPrompter, splitClip: handleSmartSplit, deleteClip, selectedClipId,
    moveClipToTrack, updateClip, uploadMode, setUploadMode, reelsFrameMode, setReelsFrameMode,
    handleMagicWandAutoEdit: () => setShowMagicModal(true),
    handleOpenDuckingModal: () => setShowDuckingModal(true),
    handleOpenGridWallModal: () => setShowGridWallModal(true),
    handleExecuteOpenCapViralReel, handleAutoSilenceCut,
    duckingSettings, activeGridWallLayout, applyVideoWallLayout,
    handleExport, undo, redo, historyIndex, isMagnetic, toggleMagnetic,
    handleAutoSequenceAllClips, handleTogglePlay, handleRewindToStart,
    playhead, setPlayhead, isPlaying, setIsPlaying, projectDuration
  }), [
    setActiveScreen, mediaPool, handleFileUpload, selectedClip, handleAddText,
    handleSmartSplit, deleteClip, selectedClipId, moveClipToTrack, updateClip,
    uploadMode, reelsFrameMode, duckingSettings, activeGridWallLayout,
    applyVideoWallLayout, handleExport, undo, redo, historyIndex, isMagnetic, toggleMagnetic,
    handleAutoSequenceAllClips, handleTogglePlay, handleRewindToStart, handleExecuteOpenCapViralReel,
    handleAutoSilenceCut, playhead, setPlayhead, isPlaying, setIsPlaying, projectDuration
  ]);

  return (
    <div className="reels-studio-root w-full h-full flex flex-col bg-[#08090C] text-zinc-100 font-sans select-none overflow-hidden text-xs relative">
      {/* 프리뷰 상단 HUD 버튼(A|B 비교 · 세이프존) 1글자 세로 깨짐 방지 */}
      <style>{`
        .reels-studio-root header button,
        .reels-studio-root [data-viewer-toolbar] button {
          white-space: nowrap;
        }
      `}</style>

      {toastMessage && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[200] px-4 py-2 bg-zinc-900/95 text-white font-bold text-xs rounded-full border border-white/15 shadow-2xl backdrop-blur-md pointer-events-none flex items-center gap-2 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-[#00E5FF] animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. AUTO EDIT & REELS DIRECTOR 모달 (순수 영상 기본 · 순차 그리드 · FX 중심) */}
      {showMagicModal && (
        <div
          onClick={() => setShowMagicModal(false)}
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[470px] bg-[#111216] border border-zinc-800 rounded-xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-4 py-3 bg-[#16181F] border-b border-zinc-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-4 rounded-full bg-[#00E5FF]" />
                <div>
                  <h3 className="text-[12.5px] font-bold text-zinc-100 tracking-tight leading-none">Reels Auto Director</h3>
                  <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">SEQUENTIAL GRID · TRANSITIONS · 35MM GRADE</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMagicModal(false)}
                className="w-7 h-7 rounded-md bg-zinc-800/70 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <SvgClose />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto hide-scrollbar">
              {/* 1. 1클릭 순차 그리드 릴스 마스터 */}
              <button
                type="button"
                onClick={handleExecuteOpenCapViralReel}
                className="w-full px-3.5 py-3 rounded-lg bg-[#00E5FF] hover:bg-[#1eeaff] text-[#090B0E] transition-colors cursor-pointer flex items-center justify-between group"
              >
                <div className="text-left">
                  <span className="block text-[12.5px] font-black tracking-tight">원클릭 순차 그리드 &amp; 리듬 컷 생성</span>
                  <span className="block text-[10.5px] text-black/75 font-medium mt-0.5">3×3 순차 팝인 → 펀치 줌 · 전환 FX · 필름 색보정 (강제 자막 없음)</span>
                </div>
                <span className="font-mono text-xs font-black px-2 py-1 rounded bg-black/15">RUN</span>
              </button>

              {/* 2. 자막/텍스트 옵션 (기본 OFF = 진짜 릴스!) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-zinc-400 font-semibold uppercase tracking-wider">Overlay Text Option</span>
                  <label className="inline-flex items-center gap-1.5 text-[10.5px] text-zinc-300 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={magicIncludeSfx}
                      onChange={(e) => setMagicIncludeSfx(e.target.checked)}
                      className="accent-[#00E5FF]"
                    />
                    전환 사운드 FX
                  </label>
                </div>
                <div className="grid grid-cols-4 gap-1 bg-[#0B0C10] p-1 rounded-lg border border-zinc-800">
                  {[
                    { id: 'none', label: '자막 없음' },
                    { id: 'custom', label: '1줄 타이틀' },
                    { id: 'qt', label: '오늘 QT' },
                    { id: 'sermon', label: '주일 설교' }
                  ].map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setMagicSourceMode(src.id)}
                      className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        magicSourceMode === src.id
                          ? 'bg-zinc-800 text-[#00E5FF] border border-zinc-600'
                          : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
                      }`}
                    >
                      {src.label}
                    </button>
                  ))}
                </div>
                {magicSourceMode === 'custom' && (
                  <input
                    type="text"
                    value={magicCustomTitle}
                    onChange={(e) => setMagicCustomTitle(e.target.value)}
                    placeholder="오프닝 1줄 타이틀 입력 (예: 2026 성탄 찬양제)"
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0C10] border border-zinc-700 text-white text-[11.5px] outline-none focus:border-[#00E5FF]"
                  />
                )}
              </div>

              {/* 3. 진짜 릴스 연출 프리셋 5종 */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-zinc-400 font-semibold uppercase tracking-wider block">Reels Style &amp; Grid Presets</span>
                <div className="space-y-1.5">
                  {[
                    {
                      key: 'SEQ_GRID_3X3',
                      tag: '3×3 GRID',
                      accent: 'bg-[#00E5FF]',
                      title: '3×3 순차 팝인 그리드 릴스 (행사·요약)',
                      desc: '웨이브 순차 그리드 오프닝 → 풀스크린 펀치 줌 & 디졸브 컷'
                    },
                    {
                      key: 'SEQ_GRID_2X2',
                      tag: '2×2 QUAD',
                      accent: 'bg-sky-400',
                      title: '2×2 쿼드 순차 빌드업 + 펀치 줌',
                      desc: '4컷 순차 팝인 오프너 → 리듬 컷 · 줌블러/필름번 전환'
                    },
                    {
                      key: 'SPLIT_EDITORIAL_4',
                      tag: 'SPLIT FX',
                      accent: 'bg-amber-400',
                      title: '스플릿 스크린 에디토리얼',
                      desc: '가로/세로 다분할 오프닝 → 시네마 톤 컷 편집'
                    },
                    {
                      key: 'DYNAMIC_BEAT_CUT',
                      tag: 'FAST BEAT',
                      accent: 'bg-rose-400',
                      title: '비트 싱크 패스트 컷 · 펀치 줌',
                      desc: '1.2초 빠른 템포 컷 · 줌 임팩트 · 휩 전환'
                    },
                    {
                      key: 'FILM_VLOG_35MM',
                      tag: '35MM FILM',
                      accent: 'bg-emerald-400',
                      title: '35mm 필름 감성 브이로그',
                      desc: 'Kodak Portra 웜 톤 · 미세 그레인 · 부드러운 켄번즈 디졸브'
                    }
                  ].map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => runMagicAction('blockbuster', p.key, magicSourceMode)}
                      className="w-full px-3 py-2.5 rounded-lg bg-[#16181F] hover:bg-[#1C1F29] border border-zinc-800 hover:border-zinc-600 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-1.5 h-7 rounded-full shrink-0 ${p.accent}`} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] font-bold text-zinc-100">{p.title}</span>
                            <span className="text-[9px] font-mono text-zinc-400 bg-black/50 px-1.5 py-0.5 rounded border border-zinc-800">{p.tag}</span>
                          </div>
                          <p className="text-[10.5px] text-zinc-400 truncate mt-0.5">{p.desc}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-zinc-500 group-hover:text-[#00E5FF] shrink-0">APPLY</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. 정밀 편집 도구 + 자막 일괄 정리 */}
              <div className="pt-3 border-t border-zinc-800 space-y-1.5">
                <span className="text-[10px] font-mono text-zinc-400 font-semibold uppercase tracking-wider block">Precision Tools</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setShowMagicModal(false); handleAutoSilenceCut(); }}
                    className="px-3 py-2 rounded-lg bg-[#16181F] hover:bg-[#1E212B] border border-zinc-800 text-zinc-200 font-semibold text-[11px] cursor-pointer flex items-center justify-between"
                  >
                    <span>무음 구간 점프컷</span>
                    <span className="text-[9.5px] font-mono text-zinc-500">CUT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowMagicModal(false); handleAutoSequenceAllClips(); }}
                    className="px-3 py-2 rounded-lg bg-[#16181F] hover:bg-[#1E212B] border border-zinc-800 text-zinc-200 font-semibold text-[11px] cursor-pointer flex items-center justify-between"
                  >
                    <span>클립 순차 정렬</span>
                    <span className="text-[9.5px] font-mono text-zinc-500">SEQ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runMagicAction('reframe')}
                    className="px-3 py-2 rounded-lg bg-[#16181F] hover:bg-[#1E212B] border border-zinc-800 text-zinc-200 font-semibold text-[11px] cursor-pointer flex items-center justify-between"
                  >
                    <span>9:16 오토 리프레임</span>
                    <span className="text-[9.5px] font-mono text-zinc-500">FIT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowMagicModal(false); handleClearAllCaptions(); }}
                    className="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-semibold text-[11px] cursor-pointer flex items-center justify-between"
                  >
                    <span>자막 일괄 제거</span>
                    <span className="text-[9.5px] font-mono text-rose-400">CLEAN</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. SMART AUDIO DUCKING DSP 모달 */}
      {showDuckingModal && (
        <div onClick={() => setShowDuckingModal(false)} className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#13151D] border border-white/15 rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400"><SvgVolumeDucking /></span>
                <div>
                  <h3 className="text-sm font-black text-white">SMART AUDIO DUCKING DSP</h3>
                  <span className="text-[10px] text-zinc-400 font-mono">AUTOMATIC BGM ATTENUATION</span>
                </div>
              </div>
              <button onClick={() => setShowDuckingModal(false)} className="text-zinc-400 hover:text-white p-1 cursor-pointer"><SvgClose /></button>
            </div>

            <div className="space-y-3.5 bg-black/40 p-4 rounded-xl border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-xs text-white block">스마트 더킹 엔진 활성화</span>
                  <span className="text-[10px] text-zinc-400">음성 감지 시 BGM 자동 감쇄</span>
                </div>
                <input type="checkbox" checked={duckingSettings.enabled} onChange={(e) => setDuckingSettings((prev) => ({ ...prev, enabled: e.target.checked }))} className="w-4 h-4 accent-[#00E5FF] cursor-pointer" />
              </div>

              <div className="space-y-1.5 pt-2 border-t border-white/10">
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="text-zinc-400">BGM 볼륨 감쇄량</span>
                  <span className="text-[#00E5FF] font-mono">{duckingSettings.reductionDb} dB</span>
                </div>
                <input type="range" min="-36" max="-6" step="1" value={duckingSettings.reductionDb} onChange={(e) => setDuckingSettings((prev) => ({ ...prev, reductionDb: Number(e.target.value) }))} className="w-full accent-[#00E5FF] cursor-pointer" />
              </div>
            </div>

            <button onClick={handleApplyDuckingSettings} className="w-full py-2.5 rounded-xl bg-[#00E5FF] text-black font-black text-xs cursor-pointer">설정 저장 및 적용</button>
          </div>
        </div>
      )}

      {/* 3. SEQUENTIAL GRID & VIDEO WALL PRO STUDIO 모달 */}
      {showGridWallModal && (
        <div onClick={() => setShowGridWallModal(false)} className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[#13151D] border border-white/15 rounded-2xl p-5 shadow-2xl flex flex-col gap-3.5 max-h-[90vh] overflow-y-auto hide-scrollbar">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-sky-500/20 text-[#00E5FF]"><SvgGridWall /></span>
                <div>
                  <h3 className="text-sm font-black text-white">SEQUENTIAL GRID STUDIO</h3>
                  <span className="text-[10px] text-zinc-400 font-mono">3×3 · 2×2 · SPLIT · STAGGERED POP-IN</span>
                </div>
              </div>
              <button onClick={() => setShowGridWallModal(false)} className="text-zinc-400 hover:text-white p-1 cursor-pointer"><SvgClose /></button>
            </div>

            {/* 그리드 레이아웃 6종 */}
            <div className="grid grid-cols-3 gap-1.5">
              {GRID_LAYOUT_PRESETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveGridWallLayout(item.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                    activeGridWallLayout === item.id ? 'bg-[#00E5FF]/15 border-[#00E5FF] text-white' : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="font-black text-xs block text-white">{item.name}</span>
                  <span className="text-[9.5px] text-zinc-400 block mt-0.5">{item.desc}</span>
                </button>
              ))}
            </div>

            {/* 순차 등장 모션 컨트롤 */}
            {activeGridWallLayout !== 'single' && (
              <div className="p-3.5 rounded-xl bg-black/45 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white block">순차 팝인 등장 (Sequential Grid)</span>
                    <span className="text-[10px] text-zinc-400">칸별로 리듬감 있게 1개씩 순차 등장</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={gridSequentialPlay}
                    onChange={(e) => setGridSequentialPlay(e.target.checked)}
                    className="w-4 h-4 accent-[#00E5FF] cursor-pointer"
                  />
                </div>

                {gridSequentialPlay && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[10px] font-mono text-zinc-400 block">등장 순서 패턴</span>
                        <select
                          value={gridPattern}
                          onChange={(e) => setGridPattern(e.target.value)}
                          className="w-full h-8 px-2 rounded-lg bg-[#0D0F14] border border-white/15 text-white text-[11px] outline-none"
                        >
                          <option value="wave">대각선 웨이브 (추천)</option>
                          <option value="ltr">좌 → 우 순차</option>
                          <option value="center">중앙 확산</option>
                          <option value="random">랜덤 팝인</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] font-mono text-zinc-400 block">등장 이펙트 FX</span>
                        <select
                          value={gridEntranceFx}
                          onChange={(e) => setGridEntranceFx(e.target.value)}
                          className="w-full h-8 px-2 rounded-lg bg-[#0D0F14] border border-white/15 text-white text-[11px] outline-none"
                        >
                          <option value="punch_in">펀치 줌 인</option>
                          <option value="slide_up">슬라이드 업</option>
                          <option value="fade">소프트 페이드</option>
                        </select>
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[10.5px]">
                        <span className="text-zinc-400 font-bold">칸별 등장 간격 (Stagger)</span>
                        <span className="font-mono text-[#00E5FF]">{Number(gridStagger).toFixed(2)}s</span>
                      </div>
                      <input
                        type="range" min="0.06" max="0.40" step="0.02"
                        value={gridStagger}
                        onChange={(e) => setGridStagger(Number(e.target.value))}
                        className="w-full accent-[#00E5FF] cursor-pointer"
                      />
                    </label>
                  </>
                )}

                <div className="grid grid-cols-2 gap-3 pt-1 border-t border-white/10">
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="text-zinc-400">셀 간격 (Gap)</span>
                      <span className="font-mono text-white">{gridGap}px</span>
                    </div>
                    <input type="range" min="0" max="14" value={gridGap} onChange={(e) => setGridGap(Number(e.target.value))} className="w-full accent-[#00E5FF] cursor-pointer" />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="text-zinc-400">모서리 라운드</span>
                      <span className="font-mono text-white">{gridRadius}px</span>
                    </div>
                    <input type="range" min="0" max="20" value={gridRadius} onChange={(e) => setGridRadius(Number(e.target.value))} className="w-full accent-[#00E5FF] cursor-pointer" />
                  </label>
                </div>

                <label className="flex items-center justify-between pt-1 text-[11px] cursor-pointer">
                  <span className="text-zinc-300 font-semibold">전체 화면 천천히 줌인 (Global Push-In)</span>
                  <input type="checkbox" checked={gridGlobalPush} onChange={(e) => setGridGlobalPush(e.target.checked)} className="w-4 h-4 accent-[#00E5FF]" />
                </label>
              </div>
            )}

            <div className="flex gap-2">
              <button type="button" onClick={() => setShowGridWallModal(false)} className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-400 font-bold text-xs cursor-pointer">취소</button>
              <button type="button" onClick={() => applyVideoWallLayout(activeGridWallLayout)} className="flex-1 py-2.5 rounded-xl bg-[#00E5FF] text-black font-black text-xs cursor-pointer">그리드 적용 및 재생</button>
            </div>
          </div>
        </div>
      )}

      {/* 4. CLEAN REELS CAPTION STUDIO 모달 (세이프존 보호 · 미니멀 타이포) */}
      {showCaptionModal && (
        <div onClick={() => setShowCaptionModal(false)} className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#13151D] border border-white/15 rounded-2xl p-5 shadow-2xl flex flex-col gap-3.5 max-h-[90vh] overflow-y-auto hide-scrollbar">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#00E5FF]/15 text-[#00E5FF]"><SvgText /></span>
                <div>
                  <h3 className="text-sm font-black text-white">CLEAN REELS CAPTION</h3>
                  <span className="text-[10px] text-zinc-400 font-mono">9:16 SAFE-ZONE AUTO-CLAMP</span>
                </div>
              </div>
              <button onClick={() => setShowCaptionModal(false)} className="text-zinc-400 hover:text-white p-1 cursor-pointer"><SvgClose /></button>
            </div>

            <textarea
              rows={2}
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              placeholder="짧고 깔끔한 1~2줄 자막을 입력하세요..."
              className="w-full p-3 bg-black/50 border border-white/15 rounded-xl text-white text-xs leading-relaxed outline-none focus:border-[#00E5FF] resize-none"
            />

            {/* 성경 구절 빠른 입력은 필요할 때만 펼쳐서 사용 */}
            <div>
              <button
                type="button"
                onClick={() => setShowScriptureHelpers((v) => !v)}
                className="text-[10.5px] font-bold text-zinc-400 hover:text-[#00E5FF] cursor-pointer"
              >
                {showScriptureHelpers ? '▾ 성경 구절 빠른 입력 접기' : '▸ 성경 구절 자동 불러오기 (선택)'}
              </button>
              {showScriptureHelpers && (
                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                  {SCRIPTURE_PRESETS.map((p) => (
                    <button key={p.label} type="button" onClick={() => setCaptionInput(p.code)} className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[#00E5FF] text-[10.5px] font-bold cursor-pointer">
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 5종 클린 스타일 */}
            <div className="space-y-1">
              {REELS_CAPTION_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setCaptionStylePreset(style.id)}
                  className={`w-full px-3 py-2 rounded-lg border text-left cursor-pointer flex items-center justify-between ${
                    captionStylePreset === style.id ? 'bg-[#00E5FF]/15 border-[#00E5FF] text-white' : 'bg-white/5 border-white/10 text-zinc-400'
                  }`}
                >
                  <div>
                    <span className="text-[11.5px] font-bold block">{style.label}</span>
                    <span className="text-[10px] text-zinc-400 block">{style.desc}</span>
                  </div>
                  {captionStylePreset === style.id && <span className="text-[#00E5FF] font-black">✓</span>}
                </button>
              ))}
            </div>

            {/* 폰트 · 위치 · 크기 · 지속시간 */}
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] text-zinc-400 font-bold block">폰트</span>
                <select value={captionFontFamily} onChange={(e) => setCaptionFontFamily(e.target.value)} className="w-full h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-white text-[11px] outline-none">
                  {STUDIO_FONTS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[10px] text-zinc-400 font-bold block">세이프존 위치</span>
                <select value={captionPosition} onChange={(e) => setCaptionPosition(e.target.value)} className="w-full h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-white text-[11px] outline-none">
                  <option value="bottom">하단 세이프존 (추천)</option>
                  <option value="center">화면 중앙</option>
                  <option value="top">상단 세이프존</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-black/40 p-2.5 rounded-xl border border-white/10 text-[11px]">
              <label className="space-y-1">
                <span className="flex justify-between text-zinc-400"><span>글자 크기</span><span className="font-mono text-[#00E5FF]">{captionFontSize}px</span></span>
                <input type="range" min="12" max="22" value={captionFontSize} onChange={(e) => setCaptionFontSize(Number(e.target.value))} className="w-full accent-[#00E5FF] cursor-pointer" />
              </label>
              <label className="space-y-1">
                <span className="flex justify-between text-zinc-400"><span>노출 시간</span><span className="font-mono text-white">{captionDuration}초</span></span>
                <input type="range" min="1" max="10" step="0.5" value={captionDuration} onChange={(e) => setCaptionDuration(Number(e.target.value))} className="w-full accent-[#00E5FF] cursor-pointer" />
              </label>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button type="button" onClick={() => setShowCaptionModal(false)} className="px-4 py-2.5 bg-white/5 border border-white/10 text-zinc-400 font-bold rounded-xl cursor-pointer">취소</button>
              <button type="button" disabled={isFetchingScripture || !captionInput.trim()} onClick={handleConfirmAddCaption} className="flex-1 py-2.5 bg-[#00E5FF] text-black font-black rounded-xl cursor-pointer disabled:opacity-40">
                {isFetchingScripture ? '처리 중...' : '자막 배치'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MP4 내보내기 설정 모달 */}
      {showExportModal && (
        <div onClick={() => setShowExportModal(false)} className="fixed inset-0 z-[125] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[#13151D] border border-white/15 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <h3 className="text-sm font-black text-white">MP4 영상 내보내기 설정</h3>
              <button onClick={() => setShowExportModal(false)} className="text-zinc-400 hover:text-white cursor-pointer"><SvgClose /></button>
            </div>

            <div className="space-y-2">
              <span className="text-[10.5px] font-mono text-zinc-400 font-bold block">RESOLUTION (9:16)</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: '720p HD (빠름)', width: 720, height: 1280 },
                  { label: '1080p FHD (권장)', width: 1080, height: 1920 }
                ].map((r) => (
                  <button
                    key={r.width}
                    type="button"
                    onClick={() => setExportOptions((prev) => ({ ...prev, width: r.width, height: r.height }))}
                    className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      exportOptions.width === r.width ? 'bg-[#00E5FF]/20 border-[#00E5FF] text-[#00E5FF]' : 'bg-white/5 border-white/10 text-zinc-400'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[10.5px] font-mono text-zinc-400 font-bold block">FRAME RATE</span>
              <div className="grid grid-cols-2 gap-2">
                {[30, 60].map((fpsVal) => (
                  <button
                    key={fpsVal}
                    type="button"
                    onClick={() => setExportOptions((prev) => ({ ...prev, fps: fpsVal }))}
                    className={`py-2 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                      exportOptions.fps === fpsVal ? 'bg-[#00E5FF]/20 border-[#00E5FF] text-[#00E5FF]' : 'bg-white/5 border-white/10 text-zinc-400'
                    }`}
                  >
                    {fpsVal} FPS
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmExport}
              className="w-full py-3 rounded-xl bg-[#00E5FF] text-black font-black text-xs cursor-pointer"
            >
              MP4 렌더링 시작 ({exportOptions.width}×{exportOptions.height} · {exportOptions.fps}fps)
            </button>
          </div>
        </div>
      )}

      {/* 6. 인코딩 프로그레스 */}
      {exportProgress > 0 && (
        <div className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 select-none">
          <div className="w-full max-w-sm bg-[#161821] border border-white/15 rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <span className="font-bold text-xs text-[#00E5FF] uppercase font-mono tracking-wider block">H.264 REELS HARDWARE ENCODING</span>
            <div className="text-4xl font-black text-white font-mono">{exportProgress}%</div>
            <div className="w-full h-3 bg-black rounded-full overflow-hidden border border-white/10">
              <div className="h-full bg-gradient-to-r from-[#00E5FF] to-blue-600 transition-all duration-150 rounded-full" style={{ width: `${exportProgress}%` }} />
            </div>
            <p className="text-xs text-zinc-400 font-mono truncate">{statusText || '고해상도 프레임 인코딩 중...'}</p>
          </div>
        </div>
      )}

      {/* 7. 메인 작업 레이아웃 분기 */}
      {isMobile ? <MobileLayout {...commonProps} /> : <DesktopLayout {...commonProps} />}

      {/* 8. 텔레프롬프터 */}
      {showPrompter && (
        <Teleprompter
          scriptText="오늘 전하는 메시지가 많은 이들에게 큰 울림과 평안으로 전달되기를 소망합니다."
          onClose={() => setShowPrompter(false)}
        />
      )}
    </div>
  );
}
