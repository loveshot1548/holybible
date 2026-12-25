// src/pages/HaesungMusicStudio.js
// Haesung Pro Music & Neon Worship VJ Studio
// - True Multi-Touch & Mouse Glissando Piano/Synth (Zero Dropouts) · 1-Finger Worship Chords · Arpeggiator · Auto-Drums on Play
// - Guitar Rhythm Highway + Scrolling TAB + Custom Chord Progressions
// - High-Density Optical Ink-Valley Sheet Music Auto-Slicer + Worship Live Bridge
// - 16 Ultra-HD 60fps Audio-Reactive Neon & Worship VJ Shaders · Web MIDI · Mic Tuner · Master FX · Live Recorder
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Headphones,
  Maximize2,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ScanLine,
  Scissors,
  SlidersHorizontal,
  Tv,
  Upload,
  X
} from 'lucide-react';
import {
  DRUM_GROOVE_PRESETS,
  DRUM_TRACKS,
  NOTE_NAMES,
  PIANO_PATCHES,
  audioEngine,
  buildWorshipChordMidi,
  detectPitchHz
} from '../components/HaesungAudioEngine';
import HaesungVjCanvas, {
  WORSHIP_VJ_SCENES,
  analyzeSheetMusicCutLines,
  getVjSceneThumbUrl,
  publishMusicWorshipSync,
  sliceSheetMusicByRatios,
  subscribeMusicWorshipSync
} from '../components/HaesungVjCanvas';
import HaesungGuitarHero from '../components/HaesungGuitarHero';

const WHITE_OFFSETS = [0, 2, 4, 5, 7, 9, 11]; // C D E F G A B
const BLACK_MAP = { 0: 1, 2: 3, 5: 6, 7: 8, 9: 10 }; // white offset -> black semitone offset
const WHITE_LABELS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

function cloneDrumGrid(grid) {
  const out = {};
  DRUM_TRACKS.forEach((tr) => {
    out[tr.id] = Array.isArray(grid?.[tr.id]) ? [...grid[tr.id]] : Array(16).fill(0);
  });
  return out;
}

export default function HaesungMusicStudio({ setIsSidebarOpen, onBack }) {
  const [activeTab, setActiveTab] = useState('play'); // 'play' | 'guitar' | 'score' | 'vj' | 'mix'

  // 글로벌 트랜스포트 · 키 · 메트로놈
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(72);
  const [clickOn, setClickOn] = useState(false);
  const [songKeyIdx, setSongKeyIdx] = useState(7); // G
  const [currentStep, setCurrentStep] = useState(-1);
  const tapTimesRef = useRef([]);

  // 피아노 · 신디 · 진짜 글리산도 상태
  const [octave, setOctave] = useState(4); // C4..B5
  const [patchId, setPatchId] = useState('grand');
  const [glissandoOn, setGlissandoOn] = useState(true);
  const [sustainOn, setSustainOn] = useState(true);
  const [holdPedal, setHoldPedal] = useState(false);
  const [chordAssist, setChordAssist] = useState(false); // 1-손가락 워십 코드
  const [arpOn, setArpOn] = useState(false);
  const [fullscreenKeys, setFullscreenKeys] = useState(false);
  const [activeMidiSet, setActiveMidiSet] = useState(() => new Set());
  const [heldMidiSet, setHeldMidiSet] = useState(() => new Set());
  const activePointersRef = useRef(new Map()); // pointerId -> { midi, chordMidis }
  const arpLastRootRef = useRef(null);

  // 무한 워십 앰비언트 패드 & 연주 시 자동 드럼 연동
  const [ambientPadOn, setAmbientPadOn] = useState(false);
  const [ambientPadVol, setAmbientPadVol] = useState(0.32);
  const [autoDrumsOnPlay, setAutoDrumsOnPlay] = useState(true);
  const [drumsEnabled, setDrumsEnabled] = useState(true);
  const [drumGrid, setDrumGrid] = useState(() => cloneDrumGrid(DRUM_GROOVE_PRESETS[0].grid));
  const [activeGrooveId, setActiveGrooveId] = useState(DRUM_GROOVE_PRESETS[0].id);
  const [fillQueued, setFillQueued] = useState(false);
  const fillQueuedRef = useRef(false);

  // 마스터 FX & 녹음 & MIDI & 튜너
  const [masterVol, setMasterVol] = useState(0.84);
  const [reverbAmt, setReverbAmt] = useState(0.30);
  const [delayAmt, setDelayAmt] = useState(0.18);
  const [cutoffHz, setCutoffHz] = useState(12500);
  const [midiDeviceName, setMidiDeviceName] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [tunerOn, setTunerOn] = useState(false);
  const [tunerReading, setTunerReading] = useState(null);
  const tunerCleanupRef = useRef(null);

  // 고밀도 광학 악보 스캐너 & 분리 상태
  const [scoreImgUrl, setScoreImgUrl] = useState('');
  const [scoreImgEl, setScoreImgEl] = useState(null);
  const [scoreTitle, setScoreTitle] = useState('');
  const [scanSensitivity, setScanSensitivity] = useState(0.58);
  const [scoreTopRatio, setScoreTopRatio] = useState(0.02);
  const [scoreBotRatio, setScoreBotRatio] = useState(0.98);
  const [scoreCutRatios, setScoreCutRatios] = useState([]);
  const [slicedSystems, setSlicedSystems] = useState([]);
  const scoreUploadRef = useRef(null);

  // 초고화질 네온 워십 VJ 스튜디오 상태
  const [vjSceneId, setVjSceneId] = useState('neon_aurora');
  const [vjCatFilter, setVjCatFilter] = useState('전체');
  const [vjSpeed, setVjSpeed] = useState(1.0);
  const [vjGlow, setVjGlow] = useState(1.15);
  const [vjAudioBars, setVjAudioBars] = useState(true);
  const [vjFullscreen, setVjFullscreen] = useState(false);
  const [syncedWorshipBanner, setSyncedWorshipBanner] = useState('');

  const [toastMsg, setToastMsg] = useState('');
  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 2500);
  }, []);

  // 마스터 FX 동기화
  useEffect(() => {
    audioEngine.setMasterFx({
      volume: masterVol,
      reverb: reverbAmt,
      delay: delayAmt,
      cutoff: cutoffHz,
      bpm
    });
  }, [masterVol, reverbAmt, delayAmt, cutoffHz, bpm]);

  // 앰비언트 워십 패드 동기화
  useEffect(() => {
    audioEngine.setAmbientPad(ambientPadOn, songKeyIdx, ambientPadVol);
    return () => {
      if (ambientPadOn) audioEngine.setAmbientPad(false);
    };
  }, [ambientPadOn, songKeyIdx, ambientPadVol]);

  // 예배자막 페이지(HaesungWorshipLive)와 양방향 실시간 연동 수신
  useEffect(() => {
    const unsub = subscribeMusicWorshipSync((ev) => {
      if (!ev || ev.source === 'music_studio') return;
      if (ev.type === 'worship_song_change') {
        setSyncedWorshipBanner(ev.title || '');
        if (ev.vjSceneId) setVjSceneId(ev.vjSceneId);
        if (ev.bpm && Number(ev.bpm) >= 40) setBpm(Number(ev.bpm));
      }
    });
    return unsub;
  }, []);

  // 피아노/신디/기타 연주 시 자동 드럼 연동 트리거
  const handleInstrumentPlayActivity = useCallback(() => {
    if (autoDrumsOnPlay && drumsEnabled && !isPlaying) {
      setIsPlaying(true);
    }
  }, [autoDrumsOnPlay, drumsEnabled, isPlaying]);

  // 노트 발음 헬퍼 (1-핑거 코드 + 서스테인 + 자동 드럼 연동)
  const triggerKeyDown = useCallback((midi, velocity = 0.85) => {
    handleInstrumentPlayActivity();
    const notes = chordAssist ? buildWorshipChordMidi(midi, songKeyIdx, 'add9') : [midi];
    arpLastRootRef.current = midi;
    notes.forEach((m, idx) => {
      audioEngine.playNote(m, velocity * (idx === 0 ? 1 : 0.78), patchId, sustainOn || holdPedal);
    });
    setActiveMidiSet((prev) => {
      const next = new Set(prev);
      notes.forEach((m) => next.add(m));
      return next;
    });
    if (holdPedal) {
      setHeldMidiSet((prev) => {
        const next = new Set(prev);
        notes.forEach((m) => next.add(m));
        return next;
      });
    }
    return notes;
  }, [handleInstrumentPlayActivity, chordAssist, songKeyIdx, patchId, sustainOn, holdPedal]);

  const releaseKeyNotes = useCallback((notes = []) => {
    if (!notes.length) return;
    setActiveMidiSet((prev) => {
      const next = new Set(prev);
      notes.forEach((m) => next.delete(m));
      return next;
    });
    if (!sustainOn && !holdPedal) {
      notes.forEach((m) => audioEngine.releaseNote(m));
    }
  }, [sustainOn, holdPedal]);

  // 홀드 페달 해제 시 유지된 노트 일괄 릴리즈
  const toggleHoldPedal = () => {
    if (holdPedal) {
      heldMidiSet.forEach((m) => audioEngine.releaseNote(m));
      setHeldMidiSet(new Set());
      setHoldPedal(false);
    } else {
      setHoldPedal(true);
    }
  };

  // Web MIDI API 실제 USB/블루투스 건반 연결!
  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') return undefined;
    let access = null;
    const onMidiMessage = (msg) => {
      const [status, note, vel] = msg.data || [];
      const cmd = status & 0xf0;
      if (cmd === 0x90 && vel > 0) {
        triggerKeyDown(note, vel / 127);
      } else if (cmd === 0x80 || (cmd === 0x90 && vel === 0)) {
        releaseKeyNotes([note]);
      } else if (cmd === 0xb0 && note === 64) {
        setSustainOn(vel >= 64);
      }
    };
    navigator.requestMIDIAccess().then((ma) => {
      access = ma;
      const attach = () => {
        const names = [];
        ma.inputs.forEach((inp) => {
          inp.onmidimessage = onMidiMessage;
          if (inp.name) names.push(inp.name);
        });
        setMidiDeviceName(names[0] || '');
      };
      attach();
      ma.onstatechange = attach;
    }).catch(() => {});
    return () => {
      if (access) access.inputs.forEach((inp) => { inp.onmidimessage = null; });
    };
  }, [triggerKeyDown, releaseKeyNotes]);

  // 16-Step 정밀 드럼 시퀀서 + 메트로놈 + 아르페지에이터 + 필인 엔진
  const drumGridRef = useRef(drumGrid);
  useEffect(() => { drumGridRef.current = drumGrid; }, [drumGrid]);
  const drumsEnabledRef = useRef(drumsEnabled);
  useEffect(() => { drumsEnabledRef.current = drumsEnabled; }, [drumsEnabled]);
  const clickOnRef = useRef(clickOn);
  useEffect(() => { clickOnRef.current = clickOn; }, [clickOn]);
  const arpOnRef = useRef(arpOn);
  useEffect(() => { arpOnRef.current = arpOn; }, [arpOn]);
  const patchIdRef = useRef(patchId);
  useEffect(() => { patchIdRef.current = patchId; }, [patchId]);
  const songKeyRef = useRef(songKeyIdx);
  useEffect(() => { songKeyRef.current = songKeyIdx; }, [songKeyIdx]);

  useEffect(() => {
    if (!isPlaying) {
      setCurrentStep(-1);
      return undefined;
    }
    let step = 0;
    const stepMs = Math.max(55, (60000 / Math.max(40, bpm)) / 4); // 16th note

    const tick = () => {
      setCurrentStep(step);
      if (clickOnRef.current && step % 4 === 0) {
        audioEngine.playClick(step === 0);
      }
      if (drumsEnabledRef.current) {
        const g = drumGridRef.current;
        if (fillQueuedRef.current && step >= 12) {
          // 마지막 박자 자동 워십 탐+스네어 필인!
          if (step === 12) audioEngine.playDrumHit('snare', 0.9);
          if (step === 13) audioEngine.playDrumHit('tom', 0.85);
          if (step === 14) audioEngine.playDrumHit('snare', 0.95);
          if (step === 15) {
            audioEngine.playDrumHit('tom', 1.0);
            audioEngine.playDrumHit('hho', 0.85);
            fillQueuedRef.current = false;
            setFillQueued(false);
          }
        } else {
          DRUM_TRACKS.forEach((tr) => {
            if (g[tr.id]?.[step]) {
              audioEngine.playDrumHit(tr.id, step % 4 === 0 ? 0.95 : 0.78);
            }
          });
        }
      }
      if (arpOnRef.current && arpLastRootRef.current !== null && step % 2 === 0) {
        const chord = buildWorshipChordMidi(arpLastRootRef.current, songKeyRef.current, 'add9');
        const note = chord[(step / 2) % chord.length];
        audioEngine.playNote(note, 0.56, patchIdRef.current, false);
      }
      step = (step + 1) % 16;
    };

    tick();
    const iv = setInterval(tick, stepMs);
    return () => clearInterval(iv);
  }, [isPlaying, bpm]);

  // =====================================================================
  // 진짜 멀티터치 & 슬라이드 글리산도 건반 핸들러 (elementFromPoint 기반 — 100% 모바일/PC 동작!)
  // =====================================================================
  const getMidiAndVelAtClientPoint = (clientX, clientY) => {
    const el = document.elementFromPoint(clientX, clientY);
    if (!el) return null;
    const keyEl = el.closest?.('[data-midi]');
    if (!keyEl) return null;
    const midi = parseInt(keyEl.getAttribute('data-midi'), 10);
    if (!Number.isFinite(midi)) return null;
    const rect = keyEl.getBoundingClientRect();
    const yFrac = Math.max(0.15, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    return { midi, velocity: 0.48 + yFrac * 0.52 };
  };

  const handlePianoPointerDown = (e) => {
    e.preventDefault();
    const hit = getMidiAndVelAtClientPoint(e.clientX, e.clientY);
    if (!hit) return;
    const notes = triggerKeyDown(hit.midi, hit.velocity);
    activePointersRef.current.set(e.pointerId, { midi: hit.midi, notes });
  };

  const handlePianoPointerMove = (e) => {
    if (!glissandoOn) return;
    if (!activePointersRef.current.has(e.pointerId)) return;
    e.preventDefault();
    const hit = getMidiAndVelAtClientPoint(e.clientX, e.clientY);
    if (!hit) return;
    const prev = activePointersRef.current.get(e.pointerId);
    if (prev.midi === hit.midi) return;
    releaseKeyNotes(prev.notes);
    const notes = triggerKeyDown(hit.midi, hit.velocity);
    activePointersRef.current.set(e.pointerId, { midi: hit.midi, notes });
  };

  const handlePianoPointerUp = (e) => {
    const prev = activePointersRef.current.get(e.pointerId);
    if (!prev) return;
    activePointersRef.current.delete(e.pointerId);
    releaseKeyNotes(prev.notes);
  };

  // 건반 데이터 (2옥타브: 14개 흰건반 + 10개 검은건반)
  const pianoKeys = useMemo(() => {
    const whites = [];
    const blacks = [];
    let whiteIdx = 0;
    for (let o = 0; o < 2; o++) {
      const oct = octave + o;
      WHITE_OFFSETS.forEach((semi, idx) => {
        const midi = (oct + 1) * 12 + semi;
        whites.push({
          midi,
          label: `${WHITE_LABELS[idx]}${idx === 0 ? oct : ''}`,
          wIdx: whiteIdx
        });
        if (BLACK_MAP[semi] !== undefined) {
          blacks.push({
            midi: (oct + 1) * 12 + BLACK_MAP[semi],
            leftPct: ((whiteIdx + 1) / 14) * 100
          });
        }
        whiteIdx++;
      });
    }
    return { whites, blacks };
  }, [octave]);

  // 탭 템포
  const handleTapTempo = () => {
    const now = performance.now();
    const recent = [...tapTimesRef.current.filter((t) => now - t < 2500), now].slice(-5);
    tapTimesRef.current = recent;
    if (recent.length >= 2) {
      const diffs = [];
      for (let i = 1; i < recent.length; i++) diffs.push(recent[i] - recent[i - 1]);
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const calc = Math.round(60000 / Math.max(250, avg));
      setBpm(Math.max(45, Math.min(180, calc)));
    }
  };

  // 고밀도 악보 업로드 & 자동 스캔
  const runOpticalScan = useCallback((imgEl, sens) => {
    if (!imgEl) return;
    const res = analyzeSheetMusicCutLines(imgEl, { sensitivity: sens });
    setScoreTopRatio(res.topRatio);
    setScoreBotRatio(res.botRatio);
    setScoreCutRatios(res.cutRatios);
    const slices = sliceSheetMusicByRatios(imgEl, res.topRatio, res.botRatio, res.cutRatios);
    setSlicedSystems(slices);
    showToast(`고밀도 광학 스캔 완료 — ${slices.length}개 악보 단(시스템) 정밀 분리됨`);
  }, [showToast]);

  const handleUploadScore = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setScoreTitle(f.name.replace(/\.[^.]+$/, ''));
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      const im = new Image();
      im.onload = () => {
        setScoreImgUrl(url);
        setScoreImgEl(im);
        runOpticalScan(im, scanSensitivity);
      };
      im.src = url;
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const handleToggleCutLineOnClick = (e) => {
    if (!scoreImgEl) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickRatio = Number(((e.clientY - rect.top) / Math.max(1, rect.height)).toFixed(4));
    if (clickRatio <= scoreTopRatio + 0.03 || clickRatio >= scoreBotRatio - 0.03) return;

    // 기존 컷선 근처 클릭 시 삭제, 아니면 추가!
    const nearIdx = scoreCutRatios.findIndex((r) => Math.abs(r - clickRatio) < 0.025);
    const nextCuts = nearIdx >= 0
      ? scoreCutRatios.filter((_, i) => i !== nearIdx)
      : [...scoreCutRatios, clickRatio].sort((a, b) => a - b);
    setScoreCutRatios(nextCuts);
    setSlicedSystems(sliceSheetMusicByRatios(scoreImgEl, scoreTopRatio, scoreBotRatio, nextCuts));
  };

  // 분리된 악보 또는 VJ 배경을 예배자막 스튜디오(HaesungWorshipLive)로 즉시 전송!
  const handleSendScoreToWorshipLive = () => {
    if (!slicedSystems.length) return showToast('먼저 악보를 업로드해 분리해 주세요.');
    publishMusicWorshipSync({
      source: 'music_studio',
      type: 'import_score_slides',
      title: scoreTitle || '악보 찬양',
      keyName: NOTE_NAMES[songKeyIdx],
      bpm,
      slices: slicedSystems.map((s) => ({ index: s.index, dataUrl: s.dataUrl }))
    });
    showToast(`악보 ${slicedSystems.length}컷을 예배자막 스튜디오로 전송했습니다!`);
  };

  const handleSyncVjToWorshipLive = (sceneIdToPush = vjSceneId) => {
    publishMusicWorshipSync({
      source: 'music_studio',
      type: 'vj_scene_sync',
      vjSceneId: sceneIdToPush,
      vjSpeed,
      vjGlow,
      bpm,
      keyName: NOTE_NAMES[songKeyIdx]
    });
    showToast('현재 VJ 네온 배경을 예배자막 송출창에 실시간 동기화했습니다!');
  };

  // 라이브 녹음 토글
  const handleToggleRecord = async () => {
    if (!isRecording) {
      const ok = audioEngine.startRecording();
      if (ok) {
        setIsRecording(true);
        showToast('마스터 오디오 녹음 시작');
      } else {
        showToast('이 브라우저에서는 녹음이 지원되지 않습니다.');
      }
    } else {
      const blob = await audioEngine.stopRecording();
      setIsRecording(false);
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `haesung_worship_mix_${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1200);
        showToast('녹음 파일이 저장되었습니다.');
      }
    }
  };

  // 크로매틱 마이크 튜너 토글
  const handleToggleTuner = async () => {
    if (tunerOn) {
      if (tunerCleanupRef.current) tunerCleanupRef.current();
      tunerCleanupRef.current = null;
      setTunerOn(false);
      setTunerReading(null);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = audioEngine.ensureContext();
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      src.connect(an);
      const buf = new Float32Array(an.fftSize);
      let alive = true;
      const poll = () => {
        if (!alive) return;
        an.getFloatTimeDomainData(buf);
        const det = detectPitchHz(buf, ctx.sampleRate);
        if (det) setTunerReading(det);
        requestAnimationFrame(poll);
      };
      poll();
      tunerCleanupRef.current = () => {
        alive = false;
        stream.getTracks().forEach((t) => t.stop());
        try { src.disconnect(); } catch (_) {}
      };
      setTunerOn(true);
    } catch (_) {
      showToast('마이크 권한을 허용해 주세요.');
    }
  };

  useEffect(() => () => {
    if (tunerCleanupRef.current) tunerCleanupRef.current();
  }, []);

  const vjCategories = ['전체', '네온', '주일', '찬양', '설교', '묵상', '블라썸'];
  const filteredVjScenes = useMemo(
    () => (vjCatFilter === '전체' ? WORSHIP_VJ_SCENES : WORSHIP_VJ_SCENES.filter((s) => s.cat === vjCatFilter)),
    [vjCatFilter]
  );

  // =====================================================================
  // 렌더링
  // =====================================================================
  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#0B0D14] text-slate-100 font-sans overflow-hidden select-none">
      <input ref={scoreUploadRef} type="file" accept="image/*" className="hidden" onChange={handleUploadScore} />

      {toastMsg && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[180] px-4 py-2 rounded-full bg-amber-400 text-slate-950 text-[12px] font-black shadow-2xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* 1. 프로 스튜디오 상단 헤더 + 글로벌 트랜스포트 바 */}
      <header className="shrink-0 px-3 sm:px-5 py-2.5 bg-[#10131C] border-b border-white/10 space-y-2 z-30">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {typeof setIsSidebarOpen === 'function' && (
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="메뉴"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
            {typeof onBack === 'function' && (
              <button
                type="button"
                onClick={onBack}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
              {[
                { id: 'play', label: 'PRO 건반·드럼' },
                { id: 'guitar', label: '기타 리듬' },
                { id: 'score', label: '광학 악보분리' },
                { id: 'vj', label: '네온 VJ' },
                { id: 'mix', label: 'MIX·튜너' }
              ].map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setActiveTab(tb.id)}
                  className={`h-8 px-3 rounded-xl text-[11.5px] font-black whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                    activeTab === tb.id
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'bg-white/[0.05] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {tb.label}
                </button>
              ))}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-1.5 shrink-0">
            {midiDeviceName && (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10.5px] font-mono font-bold">
                MIDI: {midiDeviceName}
              </span>
            )}
            {syncedWorshipBanner && (
              <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-300 text-[10.5px] font-bold truncate max-w-[160px]">
                자막연동: {syncedWorshipBanner}
              </span>
            )}
          </div>
        </div>

        {/* 글로벌 트랜스포트 + 워십 패드 + 녹음 바 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className={`h-8 px-3.5 rounded-xl font-black text-[12px] inline-flex items-center gap-1.5 cursor-pointer ${
                isPlaying ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'STOP' : 'PLAY'}</span>
            </button>

            <div className="inline-flex items-center h-8 rounded-xl bg-black/50 border border-white/10 px-1 gap-1 font-mono text-[12px]">
              <button type="button" onClick={() => setBpm((b) => Math.max(45, b - 2))} className="w-6 h-6 rounded hover:bg-white/10 flex items-center justify-center cursor-pointer"><Minus className="w-3 h-3" /></button>
              <span className="w-8 text-center font-black text-amber-300">{bpm}</span>
              <button type="button" onClick={() => setBpm((b) => Math.min(180, b + 2))} className="w-6 h-6 rounded hover:bg-white/10 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
              <button type="button" onClick={handleTapTempo} className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-black text-slate-200 cursor-pointer">TAP</button>
              <button
                type="button"
                onClick={() => setClickOn((v) => !v)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-black cursor-pointer ${clickOn ? 'bg-sky-400 text-slate-950' : 'text-slate-400'}`}
              >
                CLICK
              </button>
            </div>

            {/* Key 선택 + 무한 워십 앰비언트 패드 원클릭 */}
            <div className="inline-flex items-center h-8 rounded-xl bg-black/50 border border-white/10 px-2 gap-1.5 text-[11px] font-bold">
              <span className="text-slate-400 font-mono">KEY</span>
              <select
                value={songKeyIdx}
                onChange={(e) => setSongKeyIdx(Number(e.target.value))}
                className="bg-transparent text-amber-300 font-black outline-none cursor-pointer"
              >
                {NOTE_NAMES.map((kn, i) => <option key={kn} value={i} className="bg-slate-900">{kn}</option>)}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setAmbientPadOn((v) => !v)}
              className={`h-8 px-2.5 rounded-xl border text-[11px] font-black cursor-pointer transition-all ${
                ambientPadOn
                  ? 'bg-purple-500/25 border-purple-400 text-purple-200 shadow-[0_0_16px_rgba(168,85,247,0.35)]'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              워십 패드 ({NOTE_NAMES[songKeyIdx]}) {ambientPadOn ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleRecord}
              className={`h-8 px-3 rounded-xl font-black text-[11px] inline-flex items-center gap-1.5 cursor-pointer ${
                isRecording ? 'bg-rose-600 text-white animate-pulse' : 'bg-amber-400 text-slate-950'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isRecording ? 'bg-white' : 'bg-rose-600'}`} />
              <span>{isRecording ? '녹음 저장' : 'REC · 오디오'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSyncVjToWorshipLive(vjSceneId)}
              className="h-8 px-2.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <Tv className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">자막창 연동</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. 본문 영역 */}
      <main className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-4 pb-20">
        {/* ============================================================= */}
        {/* TAB 1: PRO 건반 (진짜 글리산도 + 1-핑거 코드 + 아르페지오) + 16-STEP 자동연동 드럼 */}
        {/* ============================================================= */}
        {activeTab === 'play' && (
          <div className="space-y-4 max-w-5xl mx-auto">
            {/* 건반 컨트롤러 카드 (불필요한 하단 설명 문구 100% 제거!) */}
            <section className={`${fullscreenKeys ? 'fixed inset-0 z-[150] bg-[#0B0D14] p-4 flex flex-col justify-between' : 'rounded-2xl bg-[#121622] border border-white/10 p-3.5 sm:p-4 space-y-3'}`}>
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] font-black tracking-wide text-white">PIANO · SYNTH CONTROLLER</span>
                    <div className="inline-flex items-center gap-1 bg-black/45 border border-white/10 rounded-lg px-1.5 py-0.5 font-mono text-[11px]">
                      <button type="button" onClick={() => setOctave((o) => Math.max(2, o - 1))} className="px-1.5 text-slate-300 hover:text-white cursor-pointer">OCT -</button>
                      <span className="text-amber-300 font-black">C{octave}-B{octave + 1}</span>
                      <button type="button" onClick={() => setOctave((o) => Math.min(6, o + 1))} className="px-1.5 text-slate-300 hover:text-white cursor-pointer">OCT +</button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFullscreenKeys((v) => !v)}
                    className="h-7 px-2.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {fullscreenKeys ? <X className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    <span>{fullscreenKeys ? '닫기' : '풀스크린 건반'}</span>
                  </button>
                </div>

                {/* 음색 패치 + 연주 어시스트 스위치 */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                    {PIANO_PATCHES.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPatchId(p.id)}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap cursor-pointer ${
                          patchId === p.id ? 'bg-amber-400 text-slate-950' : 'bg-white/[0.06] text-slate-300 hover:bg-white/12'
                        }`}
                      >
                        {p.short}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] font-black">
                    <button
                      type="button"
                      onClick={() => setGlissandoOn((v) => !v)}
                      className={`h-7 px-2.5 rounded-lg border cursor-pointer ${glissandoOn ? 'bg-sky-500/25 border-sky-400 text-sky-200' : 'bg-white/5 border-white/10 text-slate-400'}`}
                    >
                      글리산도 {glissandoOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSustainOn((v) => !v)}
                      className={`h-7 px-2.5 rounded-lg border cursor-pointer ${sustainOn ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200' : 'bg-white/5 border-white/10 text-slate-400'}`}
                    >
                      서스테인 {sustainOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={toggleHoldPedal}
                      className={`h-7 px-2.5 rounded-lg border cursor-pointer ${holdPedal ? 'bg-amber-400 text-slate-950 border-white' : 'bg-white/5 border-white/10 text-slate-400'}`}
                    >
                      HOLD
                    </button>
                    <button
                      type="button"
                      onClick={() => setChordAssist((v) => !v)}
                      className={`h-7 px-2.5 rounded-lg border cursor-pointer ${chordAssist ? 'bg-rose-500/25 border-rose-400 text-rose-200' : 'bg-white/5 border-white/10 text-slate-400'}`}
                    >
                      1-핑거 코드
                    </button>
                    <button
                      type="button"
                      onClick={() => setArpOn((v) => !v)}
                      className={`h-7 px-2.5 rounded-lg border cursor-pointer ${arpOn ? 'bg-purple-500/25 border-purple-400 text-purple-200' : 'bg-white/5 border-white/10 text-slate-400'}`}
                    >
                      ARP
                    </button>
                  </div>
                </div>
              </div>

              {/* 진짜 멀티터치 & 슬라이드 글리산도 건반 Surface (touch-action: none!) */}
              <div
                onPointerDown={handlePianoPointerDown}
                onPointerMove={handlePianoPointerMove}
                onPointerUp={handlePianoPointerUp}
                onPointerCancel={handlePianoPointerUp}
                style={{ touchAction: 'none' }}
                className={`relative w-full ${fullscreenKeys ? 'flex-1 mt-3' : 'h-[195px] sm:h-[235px]'} rounded-xl overflow-hidden bg-[#090B10] border border-white/15 select-none`}
              >
                {/* 14 흰건반 */}
                <div className="grid grid-cols-14 w-full h-full" style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
                  {pianoKeys.whites.map((wk) => {
                    const isDown = activeMidiSet.has(wk.midi) || heldMidiSet.has(wk.midi);
                    return (
                      <div
                        key={wk.midi}
                        data-midi={wk.midi}
                        className={`relative h-full border-r border-slate-300/80 last:border-r-0 flex flex-col justify-end items-center pb-2.5 transition-colors ${
                          isDown
                            ? 'bg-gradient-to-b from-amber-100 to-amber-300 shadow-inner'
                            : 'bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#E2E8F0]'
                        }`}
                      >
                        <span className={`font-mono text-[10px] font-black pointer-events-none ${isDown ? 'text-slate-950' : 'text-slate-500'}`}>
                          {wk.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* 10 검은건반 */}
                {pianoKeys.blacks.map((bk) => {
                  const isDown = activeMidiSet.has(bk.midi) || heldMidiSet.has(bk.midi);
                  return (
                    <div
                      key={bk.midi}
                      data-midi={bk.midi}
                      style={{ left: `calc(${bk.leftPct}% - 2.6%)`, width: '5.2%' }}
                      className={`absolute top-0 h-[61%] z-10 rounded-b-lg border border-black shadow-lg transition-colors ${
                        isDown
                          ? 'bg-gradient-to-b from-amber-500 to-amber-600'
                          : 'bg-gradient-to-b from-[#272A34] via-[#15171E] to-[#08090C]'
                      }`}
                    />
                  );
                })}
              </div>
            </section>

            {/* 16-STEP WORSHIP DRUM SEQUENCER (건반 연주 시 자동 시작 연동 + 프리셋 + 필인!) */}
            <section className="rounded-2xl bg-[#121622] border border-white/10 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[12.5px] font-black text-white">16-STEP WORSHIP DRUMS</span>
                  <button
                    type="button"
                    onClick={() => setAutoDrumsOnPlay((v) => !v)}
                    className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-black cursor-pointer ${
                      autoDrumsOnPlay ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300' : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    연주시 자동드럼 {autoDrumsOnPlay ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      fillQueuedRef.current = true;
                      setFillQueued(true);
                      if (!isPlaying) setIsPlaying(true);
                    }}
                    className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-black cursor-pointer ${
                      fillQueued ? 'bg-rose-500 text-white border-rose-300 animate-pulse' : 'bg-white/5 border-white/10 text-amber-300'
                    }`}
                  >
                    ⚡ FILL-IN
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDrumsEnabled((v) => !v)}
                    className={`h-7 px-3 rounded-lg text-[11px] font-black cursor-pointer ${
                      drumsEnabled ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    DRUMS {drumsEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrumGrid(cloneDrumGrid({}))}
                    className="h-7 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> CLEAR
                  </button>
                </div>
              </div>

              {/* 5종 워십 드럼 그루브 원클릭 프리셋 */}
              <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                {DRUM_GROOVE_PRESETS.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      setActiveGrooveId(pr.id);
                      setDrumGrid(cloneDrumGrid(pr.grid));
                      setBpm(pr.bpm);
                    }}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      activeGrooveId === pr.id
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-black/40 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {pr.label} ({pr.bpm})
                  </button>
                ))}
              </div>

              {/* 6트랙 × 16스텝 패드 매트릭스 */}
              <div className="overflow-x-auto hide-scrollbar">
                <div className="min-w-[600px] space-y-1.5">
                  {DRUM_TRACKS.map((tr) => (
                    <div key={tr.id} className="grid grid-cols-[66px_repeat(16,minmax(0,1fr))] gap-1 items-center">
                      <button
                        type="button"
                        onPointerDown={() => audioEngine.playDrumHit(tr.id, 0.92)}
                        className="h-8 rounded-lg bg-black/50 border border-white/10 font-mono text-[10px] font-black text-slate-200 hover:border-amber-400 cursor-pointer"
                      >
                        {tr.label}
                      </button>
                      {(drumGrid[tr.id] || Array(16).fill(0)).map((val, sIdx) => {
                        const isBeat = sIdx % 4 === 0;
                        const isCur = currentStep === sIdx;
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => {
                              setDrumGrid((prev) => ({
                                ...prev,
                                [tr.id]: prev[tr.id].map((v, i) => (i === sIdx ? (v ? 0 : 1) : v))
                              }));
                            }}
                            style={val ? { backgroundColor: tr.color } : undefined}
                            className={`h-8 rounded-lg transition-all cursor-pointer ${
                              val
                                ? 'shadow-sm'
                                : isBeat
                                ? 'bg-white/[0.09] hover:bg-white/15'
                                : 'bg-white/[0.04] hover:bg-white/10'
                            } ${isCur ? 'ring-2 ring-white scale-[1.06]' : ''}`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 2: 기타 리듬 게임 · 코드 진행 · 6줄 TAB & 프렛보드 */}
        {/* ============================================================= */}
        {activeTab === 'guitar' && (
          <div className="max-w-5xl mx-auto">
            <HaesungGuitarHero
              bpm={bpm}
              isGlobalPlaying={isPlaying}
              onUserPlayTrigger={handleInstrumentPlayActivity}
            />
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 3: 고밀도 광학 악보 스캐너 & 정밀 단락 분리 + 예배자막 직결 */}
        {/* ============================================================= */}
        {activeTab === 'score' && (
          <div className="max-w-5xl mx-auto space-y-4">
            <section className="rounded-2xl bg-[#121622] border border-white/10 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-black text-white flex items-center gap-1.5">
                    <ScanLine className="w-4 h-4 text-amber-400" />
                    고밀도 광학 오선/여백 스캔 악보 분리기
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    단순 비율 절단이 아니라 행별 잉크 밀도와 여백 계곡(Valley)을 스캔해 오선·가사 사이만 정밀 절단합니다.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scoreUploadRef.current?.click()}
                    className="h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[12px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" /> 악보 이미지 업로드
                  </button>
                  {slicedSystems.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSendScoreToWorshipLive}
                      className="h-9 px-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-[12px] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" /> 예배자막 슬라이드로 전송 ({slicedSystems.length})
                    </button>
                  )}
                </div>
              </div>

              {scoreImgUrl && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                  {/* 좌측: 스캔된 원본 악보 + 컷라인 수동 미세조정 */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <label className="flex items-center gap-2 font-bold text-slate-300">
                        <span>여백 감도</span>
                        <input
                          type="range"
                          min={20}
                          max={90}
                          value={Math.round(scanSensitivity * 100)}
                          onChange={(e) => {
                            const v = Number(e.target.value) / 100;
                            setScanSensitivity(v);
                            if (scoreImgEl) runOpticalScan(scoreImgEl, v);
                          }}
                          className="w-24 accent-amber-400"
                        />
                        <span className="font-mono text-amber-300">{Math.round(scanSensitivity * 100)}%</span>
                      </label>
                      <span className="text-[10.5px] text-slate-400">악보 클릭: 컷선 추가/삭제</span>
                    </div>

                    <div
                      onClick={handleToggleCutLineOnClick}
                      className="relative rounded-xl overflow-hidden border border-white/15 bg-white cursor-crosshair"
                    >
                      <img src={scoreImgUrl} alt="원본 악보" className="w-full h-auto block select-none pointer-events-none" />
                      {/* 상/하단 여백 트리밍 선 */}
                      <div style={{ top: `${scoreTopRatio * 100}%` }} className="absolute left-0 right-0 border-t-2 border-dashed border-emerald-500 pointer-events-none" />
                      <div style={{ top: `${scoreBotRatio * 100}%` }} className="absolute left-0 right-0 border-t-2 border-dashed border-emerald-500 pointer-events-none" />
                      {/* 자동/수동 시스템 절단선 */}
                      {scoreCutRatios.map((r, i) => (
                        <div key={i} style={{ top: `${r * 100}%` }} className="absolute left-0 right-0 border-t-2 border-rose-500 shadow-[0_0_8px_#F43F5E] pointer-events-none">
                          <span className="absolute right-1 -top-4 px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono text-[9px] font-black">
                            CUT #{i + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 우측: 정밀 분리된 악보 단(System) 카드 프리뷰 */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11.5px] font-black text-amber-300">
                      <span><Scissors className="w-3.5 h-3.5 inline mr-1" />분리된 악보 슬라이드 ({slicedSystems.length}컷)</span>
                    </div>
                    <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                      {slicedSystems.map((sl) => (
                        <div key={sl.id} className="rounded-xl overflow-hidden border border-white/15 bg-black/50">
                          <div className="px-3 py-1.5 flex items-center justify-between text-[10.5px] font-mono bg-white/5">
                            <span className="font-black text-amber-300">SYSTEM #{sl.index}</span>
                            <a
                              href={sl.dataUrl}
                              download={`${scoreTitle || 'score'}_${sl.index}.png`}
                              className="text-sky-300 hover:underline inline-flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" /> PNG
                            </a>
                          </div>
                          <img src={sl.dataUrl} alt={`단 ${sl.index}`} className="w-full h-auto bg-white block" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 4: 초고화질 네온 · 워십 오디오 리액티브 VJ 스튜디오 */}
        {/* ============================================================= */}
        {activeTab === 'vj' && (
          <div className="max-w-6xl mx-auto space-y-4">
            <div className={`${vjFullscreen ? 'fixed inset-0 z-[170] bg-black' : 'relative rounded-2xl overflow-hidden border border-white/15 aspect-video bg-black shadow-2xl'}`}>
              <HaesungVjCanvas
                sceneId={vjSceneId}
                animate={true}
                speed={vjSpeed}
                glow={vjGlow}
                audioBars={vjAudioBars}
                getEnergyFn={() => audioEngine.getSpectrumEnergy()}
                className="w-full h-full block"
              />
              {/* 우상단 오버레이 컨트롤 */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSyncVjToWorshipLive(vjSceneId)}
                  className="h-8 px-3 rounded-xl bg-sky-500/90 hover:bg-sky-400 text-slate-950 font-black text-[11px] inline-flex items-center gap-1 cursor-pointer shadow-lg"
                >
                  <Tv className="w-3.5 h-3.5" /> 예배자막 배경으로 송출
                </button>
                <button
                  type="button"
                  onClick={() => setVjFullscreen((v) => !v)}
                  className="h-8 px-2.5 rounded-xl bg-black/70 border border-white/20 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {vjFullscreen ? <X className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>{vjFullscreen ? '종료' : '풀스크린'}</span>
                </button>
              </div>
              <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/65 border border-white/15 text-[11px] font-mono text-amber-300">
                4K AUDIO-REACTIVE VJ · {WORSHIP_VJ_SCENES.find((s) => s.id === vjSceneId)?.label} · {bpm} BPM
              </div>
            </div>

            {/* VJ FX 파라미터 & 16종 초고화질 네온/워십 씬 그리드 */}
            <div className="rounded-2xl bg-[#121622] border border-white/10 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                  {vjCategories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setVjCatFilter(c)}
                      className={`h-7 px-3 rounded-lg text-[11px] font-black cursor-pointer shrink-0 ${
                        vjCatFilter === c ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-300'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 flex-wrap text-[11px] font-mono">
                  <label className="inline-flex items-center gap-1.5">
                    <span className="text-slate-400">속도</span>
                    <input type="range" min={0.3} max={2.4} step={0.1} value={vjSpeed} onChange={(e) => setVjSpeed(Number(e.target.value))} className="w-20 accent-amber-400" />
                    <b className="text-amber-300">{vjSpeed.toFixed(1)}x</b>
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <span className="text-slate-400">네온 반응</span>
                    <input type="range" min={0.4} max={2.0} step={0.1} value={vjGlow} onChange={(e) => setVjGlow(Number(e.target.value))} className="w-20 accent-sky-400" />
                    <b className="text-sky-300">{Math.round(vjGlow * 100)}%</b>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer font-sans font-bold text-slate-200">
                    <input type="checkbox" checked={vjAudioBars} onChange={(e) => setVjAudioBars(e.target.checked)} className="accent-emerald-400" />
                    <span>오디오 스펙트럼 바</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {filteredVjScenes.map((sc) => {
                  const thumb = getVjSceneThumbUrl(sc.id);
                  const isSel = vjSceneId === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setVjSceneId(sc.id);
                        handleSyncVjToWorshipLive(sc.id);
                      }}
                      className={`group relative rounded-xl overflow-hidden border text-left cursor-pointer transition-all ${
                        isSel ? 'border-amber-400 ring-2 ring-amber-400/50 scale-[1.01]' : 'border-white/10 hover:border-white/30'
                      }`}
                    >
                      <div className="aspect-video bg-black relative">
                        {thumb && <img src={thumb} alt={sc.label} className="w-full h-full object-cover" />}
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-mono font-black text-amber-300">
                          {sc.tag}
                        </span>
                      </div>
                      <div className="px-2.5 py-1.5 bg-[#0D1018] flex items-center justify-between text-[11px]">
                        <span className="font-bold text-white truncate">{sc.label}</span>
                        <span className="text-[9.5px] text-slate-400 shrink-0">{sc.cat}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 5: 마스터 MIX FX 랙 · 크로매틱 마이크 튜너 · 워십 패드 볼륨 */}
        {/* ============================================================= */}
        {activeTab === 'mix' && (
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="rounded-2xl bg-[#121622] border border-white/10 p-4 space-y-3.5">
              <div className="text-[13.5px] font-black text-white flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                MASTER BUS &amp; WORSHIP FX RACK
              </div>
              {[
                { lbl: '마스터 볼륨', val: masterVol, min: 0, max: 1, step: 0.02, set: setMasterVol, fmt: `${Math.round(masterVol * 100)}%`, col: 'accent-emerald-400' },
                { lbl: '성전 홀 리버브', val: reverbAmt, min: 0, max: 0.8, step: 0.02, set: setReverbAmt, fmt: `${Math.round(reverbAmt * 100)}%`, col: 'accent-sky-400' },
                { lbl: 'BPM 점8분 딜레이', val: delayAmt, min: 0, max: 0.6, step: 0.02, set: setDelayAmt, fmt: `${Math.round(delayAmt * 100)}%`, col: 'accent-purple-400' },
                { lbl: '로우패스 필터 컷오프', val: cutoffHz, min: 400, max: 16000, step: 100, set: setCutoffHz, fmt: `${(cutoffHz / 1000).toFixed(1)}kHz`, col: 'accent-amber-400' },
                { lbl: '앰비언트 워십 패드 레벨', val: ambientPadVol, min: 0.05, max: 0.55, step: 0.02, set: setAmbientPadVol, fmt: `${Math.round(ambientPadVol * 100)}%`, col: 'accent-rose-400' }
              ].map((fx) => (
                <label key={fx.lbl} className="block space-y-1 text-[11.5px]">
                  <div className="flex justify-between font-bold">
                    <span className="text-slate-300">{fx.lbl}</span>
                    <span className="font-mono text-amber-300">{fx.fmt}</span>
                  </div>
                  <input
                    type="range"
                    min={fx.min}
                    max={fx.max}
                    step={fx.step}
                    value={fx.val}
                    onChange={(e) => fx.set(Number(e.target.value))}
                    className={`w-full cursor-pointer ${fx.col}`}
                  />
                </label>
              ))}
            </section>

            <section className="rounded-2xl bg-[#121622] border border-white/10 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13.5px] font-black text-white flex items-center gap-1.5">
                    <Headphones className="w-4 h-4 text-sky-400" />
                    크로매틱 라이브 마이크 튜너
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleTuner}
                    className={`h-8 px-3 rounded-xl text-[11.5px] font-black cursor-pointer ${
                      tunerOn ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
                    }`}
                  >
                    {tunerOn ? '튜너 끄기' : '마이크 튜너 ON'}
                  </button>
                </div>

                <div className="p-6 rounded-2xl bg-black/55 border border-white/10 text-center space-y-2">
                  <div className="text-[46px] font-mono font-black leading-none text-amber-300">
                    {tunerReading ? tunerReading.note : '--'}
                  </div>
                  <div className="text-[12px] font-mono text-slate-400">
                    {tunerReading ? `${tunerReading.hz} Hz (${tunerReading.cents >= 0 ? `+${tunerReading.cents}` : tunerReading.cents} cents)` : '기타·보컬·악기 음정을 실시간 감지합니다'}
                  </div>
                  {tunerReading && (
                    <div className="h-2 rounded-full bg-white/10 relative overflow-hidden mt-2">
                      <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-emerald-400" />
                      <div
                        style={{ left: `${Math.max(5, Math.min(95, 50 + tunerReading.cents))}%` }}
                        className={`absolute top-0 bottom-0 w-3 -ml-1.5 rounded-full ${Math.abs(tunerReading.cents) <= 6 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/10 text-[11.5px] flex items-center justify-between">
                <span className="font-bold text-slate-300">하드웨어 USB/BT MIDI 건반</span>
                <span className={`font-mono font-black ${midiDeviceName ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {midiDeviceName || '연결 대기 중 (자동 인식)'}
                </span>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
