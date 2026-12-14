// src/components/layout/ReelsStudio.js (Full Master Code — Export Options Modal + Independent Auto Silence Jump-Cut)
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

const SvgMagicWand = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
  </svg>
);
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
const SvgZap = () => (
  <svg fill="currentColor" viewBox="0 0 24 24" className="w-4 h-4">
    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
  </svg>
);

const SCRIPTURE_PRESETS = [
  { label: '요 3:16', code: '요 3:16' },
  { label: '시 23:1', code: '시 23:1' },
  { label: '빌 4:13', code: '빌 4:13' },
  { label: '마 6:33', code: '마 6:33' },
  { label: '사 41:10', code: '사 41:10' },
  { label: '롬 8:28', code: '롬 8:28' }
];

const REELS_CAPTION_STYLES = [
  { id: 'hormozi_neon', label: 'Bold Kinetic Yellow (단어 강조 팝업)', preset: 'hormozi', bg: 'transparent', color: '#FFE600', stroke: '#000000' },
  { id: 'sermon_badge', label: 'Editorial Badge Card (상단 라벨 카드)', preset: 'sermon-badge', bg: 'linear-gradient(135deg, rgba(3,105,161,0.9), rgba(14,116,144,0.95))', color: '#FFFFFF', stroke: '#000000' },
  { id: 'cyberpunk_cyan', label: 'Cyan Accent Bar (시안 하이라이트)', preset: 'standard', bg: 'rgba(0,0,0,0.7)', color: '#00E5FF', stroke: '#000000' },
  { id: 'minimal_box', label: 'Clean White Pill (미니멀 화이트)', preset: 'standard', bg: 'rgba(255,255,255,0.95)', color: '#000000', stroke: 'transparent' },
  { id: 'gradient_gold', label: 'Scripture Gold (딥 다크 골드)', preset: 'standard', bg: 'rgba(20,15,5,0.85)', color: '#FFD700', stroke: '#5A4500' }
];

const STUDIO_FONTS = [
  { id: 'sans-serif', name: '기본 고딕' },
  { id: 'MaruBuri', name: '마루부리 명조' },
  { id: 'KyoboHandwriting', name: '교보손글씨 2025' },
  { id: 'NanumPen', name: '나눔손글씨 펜' },
  { id: 'NanumMyeongjo', name: '나눔명조' },
  { id: 'MYArirangGothic', name: '밀양아리랑 고딕' }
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

  const [magicSourceMode, setMagicSourceMode] = useState('auto');

  const [toastMessage, setToastMessage] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showToast = useCallback((msg, duration = 2400) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(null), duration);
  }, []);

  const [captionInput, setCaptionInput] = useState('');
  const [captionStylePreset, setCaptionStylePreset] = useState('hormozi_neon');
  const [captionFontFamily, setCaptionFontFamily] = useState('MaruBuri');
  const [captionBadgeText, setCaptionBadgeText] = useState('적용질문');
  const [captionDuration, setCaptionDuration] = useState(4.0);
  const [isFetchingScripture, setIsFetchingScripture] = useState(false);

  const fileInputRef = useRef(null);

  const [duckingSettings, setDuckingSettings] = useState({
    enabled: true,
    reductionDb: -18,
    attackTimeMs: 120,
    releaseTimeMs: 350,
    triggerTracks: ['V1', 'A1'],
    targetTracks: ['A2']
  });

  const [activeGridWallLayout, setActiveGridWallLayout] = useState('single');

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
        if (track?.clipIds?.includes(clipId)) {
          sourceTrackId = tId;
          break;
        }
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
    if (!targetClip) return showToast('분할할 위치의 클립을 선택하거나 바늘을 클립 위로 이동하세요.');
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

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        handleTogglePlay();
        return;
      }
      if (key === 'k') {
        e.preventDefault();
        setIsPlaying(false);
        state.setPlaybackRate(1.0);
        return;
      }
      if (key === 'l') {
        e.preventDefault();
        const nextRate = !state.isPlaying || state.playbackRate < 0 ? 1.0 : Math.min(4.0, state.playbackRate * 2);
        state.setPlaybackRate(nextRate);
        setIsPlaying(true);
        showToast(`▶ ${nextRate}x 재생`);
        return;
      }
      if (key === 'j') {
        e.preventDefault();
        const nextRate = !state.isPlaying || state.playbackRate > 0 ? -1.0 : Math.max(-4.0, state.playbackRate * 2);
        state.setPlaybackRate(nextRate);
        setIsPlaying(true);
        showToast(`◀ ${Math.abs(nextRate)}x 역재생`);
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const step = e.shiftKey ? 10 / 30 : 1 / 30;
        const nextHead = e.key === 'ArrowRight'
          ? Math.min(state.projectDuration || 10, state.playhead + step)
          : Math.max(0, state.playhead - step);
        setIsPlaying(false);
        setPlayhead(Number(nextHead.toFixed(3)));
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedClipId) {
          e.preventDefault();
          deleteClip(state.selectedClipId);
          showToast('클립이 삭제되었습니다.');
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 's') {
        e.preventDefault();
        ProjectSerializer.exportProject();
        showToast('프로젝트가 저장되었습니다.');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (key === 'b') {
        e.preventDefault();
        handleSmartSplit();
      }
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

    showToast(`미디어 ${files.length}개 업로드 및 디코딩 중...`);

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
        savedResult = { url: URL.createObjectURL(f), duration: type === 'image' ? 3.5 : 5.0, type, name: f.name };
      }

      const fileUrl = savedResult.url;
      const measuredDuration = savedResult.duration || (type === 'image' ? 3.5 : 5.0);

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
          gridConfig: { mode: 'single', rows: 2, cols: 2, gap: 4 },
          color: { lift: 0, gamma: 100, gain: 100, saturation: 100, temperature: 6500, tint: 0 },
          animation: 'none', transition: 'none', trackId
        };

        if (uploadMode === 'stack') currentVIndex = (currentVIndex % 4) + 1;
        else sequenceCursor += measuredDuration;
      } else {
        const trackId = 'A1';
        if (!updatedTracks[trackId]) updatedTracks[trackId] = { id: trackId, name: trackId, type: 'audio', clipIds: [] };
        if (!updatedTracks[trackId].clipIds) updatedTracks[trackId].clipIds = [];

        updatedTracks[trackId].clipIds.push(clipId);
        updatedClips[clipId] = {
          id: clipId, mediaId, url: fileUrl, type: 'audio', name: f.name,
          start: playhead, duration: measuredDuration, inPoint: 0, mediaOffset: 0, volume: 100, trackId
        };
      }
    }

    useNLEStore.setState({ entities: { ...state.entities, tracks: updatedTracks, clips: updatedClips } });
    setPlayhead(0);
    setIsPlaying(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast(`미디어 ${files.length}개가 타임라인에 등록되었습니다.`);
  }, [addMedia, entities, playhead, projectDuration, uploadMode, setPlayhead, setIsPlaying, showToast]);

  const handleAutoSequenceAllClips = useCallback(() => {
    const state = useNLEStore.getState();
    const clips = Object.values(state.entities.clips || {}).filter((c) => c.type === 'video' || c.type === 'image');
    if (clips.length === 0) return showToast('시퀀스를 구성할 사진이나 영상이 없습니다.');

    const sortedClips = [...clips].sort((a, b) => ((a.start || 0) !== (b.start || 0) ? (a.start || 0) - (b.start || 0) : (a.id || '').localeCompare(b.id || '')));
    let cursor = 0;
    sortedClips.forEach((c, idx) => {
      const clipDur = c.duration || 3.5;
      updateClip(c.id, {
        start: cursor, duration: clipDur, trackId: 'V1', scaling: 'fill', scale: 100,
        positionX: 0, positionY: 0, transform: { x: 0, y: 0, scale: 100, rotate: 0 },
        animation: idx % 2 === 0 ? 'zoomIn' : 'slideUp'
      });
      cursor += clipDur;
    });

    useNLEStore.setState({ projectDuration: Math.max(cursor, 3.5), playhead: 0, isPlaying: false });
    showToast(`총 ${sortedClips.length}개 클립이 0초부터 ${cursor.toFixed(1)}초까지 순차 정렬되었습니다.`);
  }, [updateClip, showToast]);

  const applyVideoWallLayout = useCallback((mode) => {
    setActiveGridWallLayout(mode);
    const state = useNLEStore.getState();
    const allVideoClips = Object.values(state.entities.clips || {}).filter((c) => c.type === 'video' || c.type === 'image');
    if (allVideoClips.length === 0) return showToast('배치할 영상이나 사진이 없습니다.');

    const targetClipId = state.selectedClipId || allVideoClips[0]?.id;
    if (!targetClipId) return;

    let gridConfig = { mode: 'matrix', rows: 2, cols: 2, gap: 4 };
    if (mode === 'single') gridConfig = { mode: 'single', rows: 1, cols: 1, gap: 0 };
    else if (mode === 'split-vertical') gridConfig = { mode: 'matrix', rows: 2, cols: 1, gap: 4 };
    else if (mode === 'split-triple') gridConfig = { mode: 'matrix', rows: 3, cols: 1, gap: 4 };
    else if (mode === 'grid-4') gridConfig = { mode: 'matrix', rows: 2, cols: 2, gap: 4 };
    else if (mode === 'pip') gridConfig = { mode: 'single' };

    const totalSlots = (gridConfig.rows || 1) * (gridConfig.cols || 1);
    const cellMedia = {};
    for (let i = 0; i < totalSlots; i++) cellMedia[i] = allVideoClips[i % allVideoClips.length]?.url || allVideoClips[0]?.url;
    gridConfig.cellMedia = cellMedia;

    updateClip(targetClipId, {
      gridConfig, scaling: 'fill', scale: 100, positionX: 0, positionY: 0,
      transform: { x: 0, y: 0, scale: 100, rotate: 0 }, crop: { left: 0, right: 0, top: 0, bottom: 0 }
    });

    setShowGridWallModal(false);
    showToast(`그리드 레이아웃(${mode})이 적용되었습니다.`);
  }, [updateClip, showToast]);

  const runMagicAction = useCallback(async (actionType, stylePresetKey = 'HOLY_CINEMATIC', chosenSource = magicSourceMode) => {
    const allClips = Object.values(entities?.clips || {});
    if (allClips.length === 0 && (mediaPool?.length || 0) === 0) return showToast('편집할 영상이나 사진을 먼저 등록해주세요.');

    if (actionType === 'all' || actionType === 'blockbuster') {
      setShowMagicModal(false);
      showToast('자동 편집 시퀀스 생성 중...');
      try {
        const result = await BlockbusterDirectorEngine.directBlockbusterReels({
          stylePreset: stylePresetKey, sourceMode: chosenSource, scriptureQuery: captionInput.trim(),
          onProgress: (_pct, msg) => showToast(msg)
        });
        showToast(`[${result.badge || '자동편집'}] 시퀀스 구성이 완료되었습니다.`);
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
        updateClip(c.id, { filterPreset: 'tealAndOrange', lutMode: 1, color: { lift: -4, gamma: 110, gain: 108, saturation: 125, temperature: 6200, tint: 4 } });
      });
      showToast('시네마틱 컬러 그레이딩 적용 완료');
    } else if (actionType === 'hook') {
      const firstClip = allClips.find((c) => c.start === 0 && (c.type === 'video' || c.type === 'image'));
      if (firstClip) {
        updateClip(firstClip.id, { scale: 118, transform: { ...(firstClip.transform || {}), scale: 118, x: 0, y: 0 }, animation: 'popIn', transition: 'filmBurn' });
      }
      showToast('오프닝 펀치 줌 연출 적용 완료');
    }
    setShowMagicModal(false);
  }, [entities?.clips, mediaPool, captionInput, magicSourceMode, updateClip, showToast]);

  // 독립 원클릭 무음 점프컷 실행기 (타임라인 덮어쓰기 없음)
  const handleAutoSilenceCut = useCallback(async () => {
    const state = useNLEStore.getState();
    const targetClip =
      (state.selectedClipId && state.entities?.clips?.[state.selectedClipId]) ||
      Object.values(state.entities?.clips || {}).find((c) => c.type === 'video' || c.type === 'audio');

    if (!targetClip || !targetClip.url) {
      return showToast('무음을 제거할 영상 또는 오디오 클립을 먼저 선택하세요.');
    }

    showToast('오디오 파형 분석 및 무음 구간 컷팅 중...');
    const res = await OpenCapReelsEngine.autoCutSilenceFromClip(targetClip.id);
    if (res.silencesRemoved > 0) {
      showToast(`무음 ${res.silencesRemoved}구간 제거 완료 (${res.savedSeconds}초 단축)`);
    } else {
      showToast('제거할 뚜렷한 무음 구간이 감지되지 않았습니다.');
    }
  }, [showToast]);

  const handleExecuteOpenCapViralReel = useCallback(async () => {
    const allClips = Object.values(entities?.clips || {});
    const videoClips = allClips.filter((c) => c.type === 'video' || c.type === 'image');
    if (videoClips.length === 0 && (mediaPool?.length || 0) === 0) return showToast('편집할 영상이나 사진을 먼저 등록해주세요.');

    setShowMagicModal(false);
    showToast('자동 릴스 마스터 시퀀스 생성 중...');
    try {
      await BlockbusterDirectorEngine.directBlockbusterReels({
        stylePreset: 'VIRAL_REELS_PRO', sourceMode: magicSourceMode, onProgress: (_pct, msg) => showToast(msg)
      });
      showToast('자동 릴스 시퀀스 구성이 완료되었습니다.');
    } catch (err) {
      showToast('바이럴 생성 오류: ' + err.message);
    }
  }, [entities?.clips, mediaPool, magicSourceMode, showToast]);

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
    if (!captionInput.trim()) return showToast('자막 또는 성경 구절을 입력하세요.');
    setIsFetchingScripture(true);
    try {
      const processedText = await checkAndFetchScripture(captionInput.trim());
      const targetTrackId = getAvailableTrackId('text', playhead, captionDuration) || 'T1';
      const selectedStyle = REELS_CAPTION_STYLES.find((s) => s.id === captionStylePreset) || REELS_CAPTION_STYLES[0];
      const dur = Number(captionDuration) || 4.0;
      const wordTokens = OpenCapReelsEngine.generateWordTokensFromSentence(processedText, playhead, dur);

      addClipToTrack(targetTrackId, {
        content: processedText, type: 'text', start: playhead, duration: dur, trackId: targetTrackId,
        _wordTokens: wordTokens,
        style: {
          fontSize: 22, preset: selectedStyle.preset || 'standard', badgeText: captionBadgeText || '적용질문',
          fontFamily: captionFontFamily || 'MaruBuri', color: selectedStyle.color, strokeWidth: 2.5,
          strokeColor: selectedStyle.stroke, backgroundColor: selectedStyle.bg, align: 'center', lineHeight: 1.35
        },
        transform: { x: 0, y: 0, scale: 100, rotate: 0 }, animation: 'popIn'
      });

      setCaptionInput('');
      setShowCaptionModal(false);
      showToast('자막 클립이 타임라인에 배치되었습니다.');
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
    <div className="w-full h-full flex flex-col bg-[#08090C] text-zinc-100 font-sans select-none overflow-hidden text-xs relative">
      {toastMessage && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[200] px-4 py-2 bg-zinc-900/90 text-white font-bold text-xs rounded-full border border-white/20 shadow-2xl backdrop-blur-md pointer-events-none animate-fade-in flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#00E5FF] animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. AUTO EDIT & SMART DIRECTOR 모달 (DaVinci / CapCut Pro 모노크롬 스타일) */}
      {showMagicModal && (
        <div
          onClick={() => setShowMagicModal(false)}
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] bg-[#111216] border border-zinc-800 rounded-xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* 헤더 */}
            <div className="px-4 py-3 bg-[#16181F] border-b border-zinc-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-4 rounded-full bg-[#00E5FF]" />
                <div>
                  <h3 className="text-[12.5px] font-bold text-zinc-100 tracking-tight leading-none">Auto Edit & Smart Director</h3>
                  <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">TIMELINE AUTOMATION · GRADE · CUT</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMagicModal(false)}
                className="w-7 h-7 rounded-md bg-zinc-800/70 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <SvgClose />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto hide-scrollbar">
              {/* 1. 원클릭 자동 시퀀스 마스터 */}
              <button
                type="button"
                onClick={handleExecuteOpenCapViralReel}
                className="w-full px-3.5 py-3 rounded-lg bg-[#00E5FF] hover:bg-[#1eeaff] text-[#090B0E] transition-colors cursor-pointer flex items-center justify-between group"
              >
                <div className="text-left">
                  <span className="block text-[12.5px] font-black tracking-tight">원클릭 자동 릴스 시퀀스 생성</span>
                  <span className="block text-[10.5px] text-black/75 font-medium mt-0.5">키네틱 자막 · 컷 편집 · 컬러 룩 · 오디오 밸런스 일괄 적용</span>
                </div>
                <span className="font-mono text-xs font-black px-2 py-1 rounded bg-black/15 group-hover:bg-black/25">RUN</span>
              </button>

              {/* 2. 연동 데이터 소스 선택 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-zinc-400 font-semibold uppercase tracking-wider">Script & Data Source</span>
                  <span className="text-[10px] font-mono text-zinc-500">LOCAL DB SYNC</span>
                </div>
                <div className="grid grid-cols-4 gap-1 bg-[#0B0C10] p-1 rounded-lg border border-zinc-800">
                  {[
                    { id: 'auto', label: '자동 감지' },
                    { id: 'qt', label: '오늘 QT' },
                    { id: 'sermon', label: '주일 설교' },
                    { id: 'cell', label: '목장 나눔' }
                  ].map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setMagicSourceMode(src.id)}
                      className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        magicSourceMode === src.id
                          ? 'bg-zinc-800 text-white border border-zinc-600 shadow-xs'
                          : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
                      }`}
                    >
                      {src.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. 시네마틱 편집 룩 프리셋 */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-zinc-400 font-semibold uppercase tracking-wider block">Look & Pacing Presets</span>
                <div className="space-y-1.5">
                  {[
                    {
                      key: 'THREE_ACT_MINISTRY_FILM',
                      tag: '3-ACT · PRO',
                      accent: 'bg-rose-400',
                      title: '3막 시네마틱 완급 연출 (다빈치 가이드)',
                      desc: '1막 순차 그리드·세리프 카드 → 2막 웜 필름룩 → 3막 비네트·더킹·라이즈인'
                    },
                    {
                      key: 'SPLIT_EDITORIAL_4',
                      tag: '4-SPLIT · NEW',
                      accent: 'bg-[#FACC15]',
                      title: 'Split Screen Editorial (다빈치 스타일)',
                      desc: '4분할 스플릿 오프닝 · Write-On 대형 타이틀 · 타이핑/라이저 싱크'
                    },
                    {
                      key: 'HOLY_CINEMATIC',
                      tag: '2.39:1',
                      accent: 'bg-sky-400',
                      title: 'Cinematic Widescreen',
                      desc: '아나모픽 레터박스 · Teal & Orange 그레이딩 · 안정적 컷 호흡'
                    },
                    {
                      key: 'DARK_KNIGHT_TRAILER',
                      tag: 'HIGH-CONTRAST',
                      accent: 'bg-amber-400',
                      title: 'Dynamic Fast Cut',
                      desc: '고대비 톤 매핑 · 빠른 비트 전환 · 임팩트 사운드 라이저'
                    },
                    {
                      key: 'A24_SANCTUARY_DOCU',
                      tag: '35MM FILM',
                      accent: 'bg-emerald-400',
                      title: 'Film Documentary',
                      desc: 'Kodak Portra 웜 톤 · 35mm 소프트 그레인 · 차분한 디졸브'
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

              {/* 4. 개별 편집 자동화 도구 */}
              <div className="pt-3 border-t border-zinc-800 space-y-1.5">
                <span className="text-[10px] font-mono text-zinc-400 font-semibold uppercase tracking-wider block">Precision Tools</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setShowMagicModal(false); handleAutoSilenceCut(); }}
                    className="px-3 py-2 rounded-lg bg-[#16181F] hover:bg-[#1E212B] border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-[11px] text-left cursor-pointer flex items-center justify-between"
                  >
                    <span>무음 구간 점프컷</span>
                    <span className="text-[9.5px] font-mono text-zinc-500">CUT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowMagicModal(false); handleAutoSequenceAllClips(); }}
                    className="px-3 py-2 rounded-lg bg-[#16181F] hover:bg-[#1E212B] border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-[11px] text-left cursor-pointer flex items-center justify-between"
                  >
                    <span>클립 순차 정렬</span>
                    <span className="text-[9.5px] font-mono text-zinc-500">SEQ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runMagicAction('reframe')}
                    className="px-3 py-2 rounded-lg bg-[#16181F] hover:bg-[#1E212B] border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-[11px] text-left cursor-pointer flex items-center justify-between"
                  >
                    <span>9:16 오토 리프레임</span>
                    <span className="text-[9.5px] font-mono text-zinc-500">FIT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runMagicAction('beat')}
                    className="px-3 py-2 rounded-lg bg-[#16181F] hover:bg-[#1E212B] border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-[11px] text-left cursor-pointer flex items-center justify-between"
                  >
                    <span>비트 싱크 컷팅</span>
                    <span className="text-[9.5px] font-mono text-zinc-500">BPM</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. SMART AUDIO DUCKING DSP 모달 */}
      {showDuckingModal && (
        <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in select-none">
          <div className="w-full max-w-md bg-[#13151D] border border-white/15 rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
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

            <div className="space-y-3.5 bg-black/40 p-4 rounded-2xl border border-white/10">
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

            <button onClick={handleApplyDuckingSettings} className="w-full py-3 rounded-xl bg-[#00E5FF] text-black font-black text-xs cursor-pointer shadow-md active:scale-95">설정 저장 및 오디오 트랙 적용</button>
          </div>
        </div>
      )}

      {/* 3. VIDEO WALL GRID STUDIO 모달 */}
      {showGridWallModal && (
        <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in select-none">
          <div className="w-full max-w-lg bg-[#13151D] border border-white/15 rounded-3xl p-5 shadow-2xl flex flex-col gap-3.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-sky-500/20 text-[#00E5FF]"><SvgGridWall /></span>
                <h3 className="text-sm font-black text-white">VIDEO WALL GRID STUDIO</h3>
              </div>
              <button onClick={() => setShowGridWallModal(false)} className="text-zinc-400 hover:text-white p-1 cursor-pointer"><SvgClose /></button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'single', name: '단일 9:16', desc: '1개 전체' },
                { id: 'split-vertical', name: '상/하 2분할', desc: '2등분 꽉 채움' },
                { id: 'split-triple', name: '3단 스택', desc: '3등분 꽉 채움' },
                { id: 'grid-4', name: '4분할 쿼드', desc: '2×2 꽉 채움' },
                { id: 'pip', name: 'PIP 오버레이', desc: '화면 속 화면' }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => applyVideoWallLayout(item.id)}
                  className={`p-2 rounded-xl border text-left cursor-pointer ${
                    activeGridWallLayout === item.id ? 'bg-[#00E5FF]/20 border-[#00E5FF] text-white' : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="font-black text-xs block text-white">{item.name}</span>
                  <span className="text-[9.5px] text-zinc-500 block truncate">{item.desc}</span>
                </button>
              ))}
            </div>

            <button onClick={() => setShowGridWallModal(false)} className="w-full py-2.5 rounded-xl bg-[#00E5FF] text-black font-black text-xs cursor-pointer">닫기</button>
          </div>
        </div>
      )}

      {/* 4. PRO REELS CAPTION & SCRIPTURE STUDIO 모달 */}
      {showCaptionModal && (
        <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in select-none">
          <div className="w-full max-w-lg bg-[#13151D] border border-white/15 rounded-3xl p-6 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto hide-scrollbar">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#00E5FF]/20 text-[#00E5FF]"><SvgText /></span>
                <h3 className="text-sm font-black text-white">REELS CAPTION & SCRIPTURE</h3>
              </div>
              <button onClick={() => setShowCaptionModal(false)} className="text-zinc-400 hover:text-white p-1 cursor-pointer"><SvgClose /></button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {SCRIPTURE_PRESETS.map((p) => (
                <button key={p.label} type="button" onClick={() => setCaptionInput(p.code)} className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[#00E5FF] text-[11px] font-bold cursor-pointer">
                  {p.label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              placeholder="예: 요 3:16 또는 오늘 묵상한 핵심 구절을 입력하세요..."
              className="w-full p-3 bg-black/50 border border-white/15 rounded-xl text-white text-xs leading-relaxed outline-none focus:border-[#00E5FF] resize-none"
            />

            <div className="grid grid-cols-3 gap-1.5">
              {STUDIO_FONTS.map((f) => (
                <button key={f.id} type="button" onClick={() => setCaptionFontFamily(f.id)} className={`py-2 px-2.5 rounded-xl border text-center cursor-pointer ${captionFontFamily === f.id ? 'bg-[#00E5FF]/20 border-[#00E5FF] text-[#00E5FF] font-black' : 'bg-white/5 border-white/10 text-zinc-300'}`}>
                  <span style={{ fontFamily: f.id }} className="text-xs truncate block">{f.name}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {REELS_CAPTION_STYLES.map((style) => (
                <button key={style.id} type="button" onClick={() => setCaptionStylePreset(style.id)} className={`p-2.5 rounded-xl border text-left cursor-pointer flex items-center justify-between ${captionStylePreset === style.id ? 'bg-[#00E5FF]/20 border-[#00E5FF] text-white font-black' : 'bg-white/5 border-white/10 text-zinc-400'}`}>
                  <span className="text-[11px]">{style.label}</span>
                  {captionStylePreset === style.id && <span className="text-[#00E5FF]">✓</span>}
                </button>
              ))}
            </div>

            {captionStylePreset === 'sermon_badge' && (
              <input type="text" value={captionBadgeText} onChange={(e) => setCaptionBadgeText(e.target.value)} placeholder="상단 뱃지 문구 (예: 적용질문)" className="w-full px-3 py-2 bg-black border border-sky-500/40 rounded-lg text-white font-bold text-xs outline-none" />
            )}

            <div className="flex items-center justify-between bg-black/40 p-3 rounded-xl border border-white/10 text-xs">
              <span className="text-zinc-400 font-bold">노출 지속 시간:</span>
              <div className="flex items-center gap-1.5 font-mono">
                <input type="number" min="1" max="30" step="0.5" value={captionDuration} onChange={(e) => setCaptionDuration(e.target.value)} className="w-16 px-2 py-1 bg-black border border-white/20 rounded text-right font-bold text-white outline-none" />
                <span className="text-zinc-400">초</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button type="button" onClick={() => setShowCaptionModal(false)} className="flex-1 py-2.5 bg-white/5 border border-white/10 text-zinc-400 font-bold rounded-xl cursor-pointer">취소</button>
              <button type="button" disabled={isFetchingScripture || !captionInput.trim()} onClick={handleConfirmAddCaption} className="flex-2 py-2.5 bg-gradient-to-r from-[#00E5FF] to-blue-600 text-black font-black rounded-xl cursor-pointer disabled:opacity-40">
                {isFetchingScripture ? '검색 중...' : '타임라인에 자막 생성'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MP4 내보내기 해상도 · FPS 설정 모달 */}
      {showExportModal && (
        <div className="fixed inset-0 z-[125] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
          <div className="w-full max-w-sm bg-[#13151D] border border-white/15 rounded-3xl p-5 shadow-2xl space-y-4">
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
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00E5FF] to-blue-600 text-black font-black text-xs cursor-pointer active:scale-95"
            >
              MP4 렌더링 시작 ({exportOptions.width}×{exportOptions.height} · {exportOptions.fps}fps)
            </button>
          </div>
        </div>
      )}

      {/* 6. 인코딩 프로그레스 */}
      {exportProgress > 0 && (
        <div className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 select-none animate-fade-in">
          <div className="w-full max-w-sm bg-[#161821] border border-white/15 rounded-3xl p-6 shadow-2xl space-y-4 text-center">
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