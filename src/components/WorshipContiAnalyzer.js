// src/components/WorshipContiAnalyzer.js
// 해성교회 찬양 콘티 · 송폼 자동 분석 & 악보 오선 단 분리 스튜디오 Pro v4.0 (Moises + 콘티곰 통합형)
// - 음원(MP3/WAV) 업로드 -> Novelty 송폼 분할 + BPM + 원곡 키 + 구간별 코드 진행(Chromagram) 자동 추출
// - Moises 스타일 실시간 연습 데크:
//   1) 재생 속도 조절 (0.75x / 0.85x / 1.0x / 1.15x · 음정 보존)
//   2) A-B 구간 무한 반복 루프 (선택한 송폼 구간만 자동 루프 연습)
//   3) Web Audio 실시간 Stem-EQ 필터 (전체 / 보컬 줄이기 MR(Mid-Side 캔슬) / 보컬 집중 / 리듬·베이스 집중)
// - A4 악보 이미지 업로드 -> 수평 잉크 투영 알고리즘으로 오선 단(System) 자동 분할 + 민감도 슬라이더 + 송폼 태그 + 예배 자막 스튜디오 원클릭 전송
// - 데스크톱 좌/우 독립 스크롤(박스 늘어남·공백 0%) + 모바일 능동형 스택
import React, { useState, useRef, useEffect } from 'react';
import {
  Copy,
  Download,
  FileAudio,
  FileImage,
  Loader2,
  Monitor,
  Music,
  Pause,
  Play,
  Plus,
  Repeat,
  Scissors,
  Sliders,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { NOTE_NAMES, analyzeAudioFileForConti, sliceSheetMusicImage } from '../audio/WorshipAudioEngine';

const CONTI_STORAGE_KEY = 'haesung_worship_conti_sheets_v3';
const WORSHIP_LIVE_BC = 'haesung_worship_live_bc_v4';

const BADGE_PRESETS = [
  { code: 'Intro', color: 'slate', label: 'Intro' },
  { code: 'V1', color: 'sky', label: 'V1' },
  { code: 'V2', color: 'sky', label: 'V2' },
  { code: 'Pre-C', color: 'indigo', label: 'Pre-C' },
  { code: 'C', color: 'amber', label: 'C' },
  { code: 'C×2', color: 'amber', label: 'C×2' },
  { code: 'Inst', color: 'teal', label: 'Inst' },
  { code: '멘트', color: 'emerald', label: '멘트' },
  { code: 'B', color: 'violet', label: 'Bridge' },
  { code: 'O', color: 'emerald', label: 'Outro' }
];

const BADGE_COLOR_CLS = {
  sky: 'bg-sky-500/18 text-sky-400 border-sky-400/35',
  amber: 'bg-amber-500/18 text-amber-400 border-amber-400/35',
  teal: 'bg-teal-500/18 text-teal-400 border-teal-400/35',
  emerald: 'bg-emerald-500/18 text-emerald-400 border-emerald-400/35',
  violet: 'bg-violet-500/18 text-violet-400 border-violet-400/35',
  indigo: 'bg-indigo-500/18 text-indigo-400 border-indigo-400/35',
  slate: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/35'
};

function createSampleContiSheet() {
  return {
    id: 'conti_default_1',
    title: '주의 자녀로 산다는 것은',
    originalKey: 'A',
    teamKey: 'C',
    bpm: 68,
    timeSig: '4/4',
    summary: '어쿠스틱 피아노 중심의 잔잔한 고백으로 시작해, 중반부 풀밴드 진입 후 후렴을 반복하며 점점 빌드업되는 편곡',
    duration: 354,
    waveformPeaks: [],
    sections: [
      {
        id: 's1',
        code: 'V1',
        color: 'sky',
        startSec: 0,
        endSec: 32,
        dynamics: 1,
        chords: ['A', 'E', 'F#m', 'D'],
        title: '건반과 보컬로 잔잔하게 시작',
        memos: ['건반 · 메인 피아노 아르페지오', '보컬 · 여성 인도자 솔로']
      },
      {
        id: 's2',
        code: 'V2',
        color: 'sky',
        startSec: 32,
        endSec: 68,
        dynamics: 2,
        chords: ['A', 'E', 'F#m', 'D'],
        title: '패드와 통기타 가볍게 얹어 빌드업',
        memos: ['통기타 · 8비트 부드러운 스트럼', '신스 · 웜 패드 페이드인']
      },
      {
        id: 's3',
        code: 'C',
        color: 'amber',
        startSec: 68,
        endSec: 112,
        dynamics: 3,
        chords: ['D', 'A', 'E', 'F#m'],
        title: '첫 후렴 전개 · 리듬 진입',
        memos: ['드럼 · 림샷과 가벼운 킥', '베이스 · 루트 롱톤']
      },
      {
        id: 's4',
        code: 'Inst',
        color: 'teal',
        startSec: 112,
        endSec: 140,
        dynamics: 3,
        chords: ['D', 'E', 'F#m', 'A'],
        title: '간주 · 일렉 딜레이 라인 & 호흡',
        memos: ['일렉 · 점8분음표 딜레이 리프', '건반 · 탑노트 아르페지오']
      },
      {
        id: 's5',
        code: '멘트',
        color: 'emerald',
        startSec: 140,
        endSec: 185,
        dynamics: 1,
        chords: ['D', 'A', 'Bm', 'E'],
        title: '인도자 짧은 기도 · 말씀 멘트',
        memos: ['건반 · 패드 + 코드 롱톤', '드럼 · 완전 휴지']
      },
      {
        id: 's6',
        code: 'C×2',
        color: 'amber',
        startSec: 257,
        endSec: 330,
        dynamics: 4,
        chords: ['D', 'A', 'E', 'F#m'],
        title: '풀밴드 고조, 하이라이트 반복',
        memos: ['드럼 · 풀 스트로크와 탐 채우기', '보컬 · 전체 합창과 애드리브', '일렉 · 드라이브 고조']
      },
      {
        id: 's7',
        code: 'O',
        color: 'emerald',
        startSec: 330,
        endSec: 354,
        dynamics: 1,
        chords: ['D', 'E', 'A', 'A'],
        title: '건반·기타 여운 남기며 페이드아웃',
        memos: ['드럼 · 심벌 페이드아웃', '건반 · 텐션 코드 마무리']
      }
    ]
  };
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function transposeChordLabel(chordStr, semitones) {
  if (!chordStr || !semitones) return chordStr;
  const m = String(chordStr).match(/^([A-G][#b]?)(.*)$/);
  if (!m) return chordStr;
  const flats = { Db: 'C#', Eb: 'Eb', Gb: 'F#', Ab: 'Ab', Bb: 'Bb', 'D#': 'Eb', 'G#': 'Ab', 'A#': 'Bb' };
  const norm = flats[m[1]] || m[1];
  const idx = NOTE_NAMES.indexOf(norm);
  if (idx < 0) return chordStr;
  const nextIdx = ((idx + semitones) % 12 + 12) % 12;
  return `${NOTE_NAMES[nextIdx]}${m[2]}`;
}

function loadContiSheets() {
  try {
    const raw = localStorage.getItem(CONTI_STORAGE_KEY);
    if (!raw) return [createSampleContiSheet()];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [createSampleContiSheet()];
  } catch (_) {
    return [createSampleContiSheet()];
  }
}

export default function WorshipContiAnalyzer({
  theme,
  onApplySectionToMixer,
  notify
}) {
  const [sheets, setSheets] = useState(() => loadContiSheets());
  const [activeSheetId, setActiveSheetId] = useState(() => sheets[0]?.id || '');
  const [rightTab, setRightTab] = useState('timeline'); // 'timeline' | 'slicer'
  const [analyzing, setAnalyzing] = useState(false);

  // 음원 연습 데크 상태 (속도 · A-B 구간 루프 · 실시간 Stem-EQ 필터)
  const [audioUrl, setAudioUrl] = useState('');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [loopSectionId, setLoopSectionId] = useState('');
  const [stemFocus, setStemFocus] = useState('full'); // 'full' | 'mr_vocal_cut' | 'vocal_focus' | 'rhythm_bass'

  // 악보 단(오선) 자동 분리 상태
  const [scoreRawUrl, setScoreRawUrl] = useState('');
  const [scoreFileName, setScoreFileName] = useState('');
  const [sliceSensitivity, setSliceSensitivity] = useState(0.015);
  const [slicedStaves, setSlicedStaves] = useState([]);
  const [slicingScore, setSlicingScore] = useState(false);
  const [newMemoInputs, setNewMemoInputs] = useState({});

  const audioRef = useRef(null);
  const audioInputRef = useRef(null);
  const scoreInputRef = useRef(null);
  const stemCtxRef = useRef(null);
  const stemNodesRef = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(CONTI_STORAGE_KEY, JSON.stringify(sheets)); } catch (_) {}
  }, [sheets]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (stemCtxRef.current) { try { stemCtxRef.current.close(); } catch (_) {} }
    };
  }, [audioUrl]);

  // 실시간 재생 속도 반영 (음정 보존)
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
      audioRef.current.preservesPitch = true;
    }
  }, [playbackRate, audioUrl]);

  // Web Audio 실시간 Stem-EQ & Mid-Side 보컬 감쇄(MR) 그래프 구축
  const ensureStemAudioGraph = () => {
    const el = audioRef.current;
    if (!el || stemCtxRef.current) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = new AC();
      const src = ctx.createMediaElementSource(el);
      const splitter = ctx.createChannelSplitter(2);

      // 1) Normal / EQ Path
      const normalGain = ctx.createGain();
      const eqLow = ctx.createBiquadFilter(); eqLow.type = 'lowshelf'; eqLow.frequency.value = 220;
      const eqMid = ctx.createBiquadFilter(); eqMid.type = 'peaking'; eqMid.frequency.value = 1800; eqMid.Q.value = 0.9;
      const eqHigh = ctx.createBiquadFilter(); eqHigh.type = 'highshelf'; eqHigh.frequency.value = 5000;
      src.connect(eqLow); eqLow.connect(eqMid); eqMid.connect(eqHigh); eqHigh.connect(normalGain); normalGain.connect(ctx.destination);

      // 2) Mid-Side Vocal Reduction Path (L - R 위상 반전으로 중앙 보컬 상쇄 + 저음 베이스 보존!)
      const mrGain = ctx.createGain();
      mrGain.gain.value = 0;
      const invR = ctx.createGain(); invR.gain.value = -1;
      const sideSum = ctx.createGain();
      const bassKeep = ctx.createBiquadFilter(); bassKeep.type = 'lowpass'; bassKeep.frequency.value = 170;
      const bassKeepGain = ctx.createGain(); bassKeepGain.gain.value = 0.85;

      src.connect(splitter);
      splitter.connect(sideSum, 0);
      splitter.connect(invR, 1);
      invR.connect(sideSum);
      sideSum.connect(mrGain);
      src.connect(bassKeep);
      bassKeep.connect(bassKeepGain);
      bassKeepGain.connect(mrGain);
      mrGain.connect(ctx.destination);

      stemCtxRef.current = ctx;
      stemNodesRef.current = { normalGain, mrGain, eqLow, eqMid, eqHigh };
    } catch (_) {}
  };

  useEffect(() => {
    const n = stemNodesRef.current;
    const ctx = stemCtxRef.current;
    if (!n || !ctx) return;
    const now = ctx.currentTime;
    if (stemFocus === 'mr_vocal_cut') {
      n.normalGain.gain.setTargetAtTime(0.12, now, 0.05);
      n.mrGain.gain.setTargetAtTime(0.95, now, 0.05);
      n.eqLow.gain.setTargetAtTime(2, now, 0.05);
      n.eqMid.gain.setTargetAtTime(-10, now, 0.05);
      n.eqHigh.gain.setTargetAtTime(0, now, 0.05);
    } else if (stemFocus === 'vocal_focus') {
      n.normalGain.gain.setTargetAtTime(1.0, now, 0.05);
      n.mrGain.gain.setTargetAtTime(0, now, 0.05);
      n.eqLow.gain.setTargetAtTime(-12, now, 0.05);
      n.eqMid.gain.setTargetAtTime(7, now, 0.05);
      n.eqHigh.gain.setTargetAtTime(-4, now, 0.05);
    } else if (stemFocus === 'rhythm_bass') {
      n.normalGain.gain.setTargetAtTime(1.0, now, 0.05);
      n.mrGain.gain.setTargetAtTime(0, now, 0.05);
      n.eqLow.gain.setTargetAtTime(9, now, 0.05);
      n.eqMid.gain.setTargetAtTime(-9, now, 0.05);
      n.eqHigh.gain.setTargetAtTime(4, now, 0.05);
    } else {
      n.normalGain.gain.setTargetAtTime(1.0, now, 0.05);
      n.mrGain.gain.setTargetAtTime(0, now, 0.05);
      n.eqLow.gain.setTargetAtTime(0, now, 0.05);
      n.eqMid.gain.setTargetAtTime(0, now, 0.05);
      n.eqHigh.gain.setTargetAtTime(0, now, 0.05);
    }
  }, [stemFocus]);

  const activeSheet = sheets.find((s) => s.id === activeSheetId) || sheets[0];
  const loopSecObj = (activeSheet?.sections || []).find((s) => s.id === loopSectionId) || null;

  const updateSheet = (patch) => {
    setSheets((prev) => prev.map((s) => (s.id === activeSheet.id ? { ...s, ...patch } : s)));
  };

  const updateSection = (secId, patch) => {
    updateSheet({
      sections: (activeSheet.sections || []).map((sec) => (sec.id === secId ? { ...sec, ...patch } : sec))
    });
  };

  // 음원 업로드 -> Novelty 송폼 + 구간별 크로마 코드 진행 자동 분석
  const handleUploadAudio = async (file) => {
    if (!file) return;
    setAnalyzing(true);
    try {
      const result = await analyzeAudioFileForConti(file);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(URL.createObjectURL(file));
      setAudioPlaying(false);
      setAudioTime(0);
      setLoopSectionId('');

      const newSheet = {
        id: `conti_${Date.now()}`,
        title: result.title,
        originalKey: result.originalKeyLabel,
        teamKey: activeSheet?.teamKey || result.originalKeyLabel.replace('m', ''),
        bpm: result.bpm,
        timeSig: result.timeSig,
        summary: result.summary,
        duration: Math.round(result.duration),
        waveformPeaks: result.waveformPeaks,
        sections: result.sections
      };
      setSheets((prev) => [newSheet, ...prev.slice(0, 19)]);
      setActiveSheetId(newSheet.id);
      setRightTab('timeline');
      notify?.(`[${result.title}] 분석 완료! (${result.originalKeyLabel}키 · ${result.bpm} BPM · ${result.sections.length}구간 + 코드 추출)`);
    } catch (err) {
      notify?.(`음원 분석 실패: ${err?.message || 'MP3/WAV 파일을 확인해 주세요.'}`);
    } finally {
      setAnalyzing(false);
    }
  };

  // 악보 업로드 -> 수평 잉크 투영 알고리즘으로 오선 단(System) 자동 분할!
  const runScoreSlicer = async (dataUrl, sens) => {
    if (!dataUrl) return;
    setSlicingScore(true);
    try {
      const res = await sliceSheetMusicImage(dataUrl, sens);
      setSlicedStaves(res.slices);
    } catch (err) {
      notify?.(err?.message || '악보 단 분리 중 오류가 발생했습니다.');
    } finally {
      setSlicingScore(false);
    }
  };

  const handleUploadScore = (file) => {
    if (!file) return;
    setScoreFileName(file.name);
    const cleanName = file.name.replace(/\.[^.]+$/, '');
    const keyMatch = cleanName.match(/\b([A-G][#b]?)\s*(?:key|키|코드)?\b/i);
    if (keyMatch) {
      updateSheet({ teamKey: keyMatch[1].toUpperCase(), title: activeSheet.title || cleanName });
    }
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = async () => {
        const url = String(reader.result || '');
        setScoreRawUrl(url);
        setRightTab('slicer');
        await runScoreSlicer(url, sliceSensitivity);
        notify?.(`악보 [${file.name}] 오선 단 자동 분리 완료!`);
      };
      reader.readAsDataURL(file);
    } else {
      notify?.('현재 악보 자동 분할은 이미지(JPG/PNG) 파일을 지원합니다.');
    }
  };

  // 분할된 악보 단들을 예배 자막 스튜디오(HaesungWorshipLive)로 1클릭 전송!
  const handleSendSlicesToWorshipLive = () => {
    if (!slicedStaves.length) return;
    if (typeof BroadcastChannel === 'undefined') return notify?.('브라우저 BroadcastChannel을 지원하지 않습니다.');
    try {
      const now = Date.now();
      const cue = {
        id: `cue_conti_score_${now}`,
        type: 'image',
        title: `악보 · ${activeSheet.title || scoreFileName} (${slicedStaves.length}단)`,
        slides: slicedStaves.map((st, idx) => ({
          id: `sl_cs_${now}_${idx}`,
          header: `[${st.sectionCode}] ${activeSheet.title} (${idx + 1}/${slicedStaves.length})`,
          text: '',
          sub: st.memo || '',
          image: st.imageUrl,
          thumb: st.imageUrl
        }))
      };
      const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
      bc.postMessage({ type: 'ADD_ART_CUE', cue });
      setTimeout(() => bc.close(), 300);
      notify?.(`분리된 악보 ${slicedStaves.length}단을 [예배 자막 스튜디오] 큐시트로 즉시 전송했습니다!`);
    } catch (_) {
      notify?.('전송에 실패했습니다.');
    }
  };

  const handleToggleAudioPlay = () => {
    const el = audioRef.current;
    if (!el || !audioUrl) return;
    ensureStemAudioGraph();
    if (stemCtxRef.current?.state === 'suspended') stemCtxRef.current.resume().catch(() => {});
    if (el.paused) { el.play().catch(() => {}); setAudioPlaying(true); }
    else { el.pause(); setAudioPlaying(false); }
  };

  const handleSeekToSection = (sec, autoLoop = false) => {
    if (autoLoop) {
      setLoopSectionId((cur) => (cur === sec.id ? '' : sec.id));
    }
    if (audioRef.current && audioUrl) {
      ensureStemAudioGraph();
      if (stemCtxRef.current?.state === 'suspended') stemCtxRef.current.resume().catch(() => {});
      audioRef.current.currentTime = sec.startSec || 0;
      audioRef.current.play().catch(() => {});
      setAudioPlaying(true);
    }
  };

  const handleCopyKakaoText = async () => {
    if (!activeSheet) return;
    const origIdx = NOTE_NAMES.indexOf(String(activeSheet.originalKey || 'C').replace('m', ''));
    const teamIdx = NOTE_NAMES.indexOf(String(activeSheet.teamKey || 'C').replace('m', ''));
    const diff = origIdx >= 0 && teamIdx >= 0 ? ((teamIdx - origIdx + 18) % 12) - 6 : 0;

    const flowStr = (activeSheet.sections || []).map((s) => s.code).join(' → ');
    const lines = [
      `🎵 [찬양 콘티] ${activeSheet.title}`,
      `• 키: 원곡 ${activeSheet.originalKey} → 팀 악보 ${activeSheet.teamKey} | ${activeSheet.bpm} BPM | ${activeSheet.timeSig}`,
      `• 송폼: ${flowStr}`,
      `• 편곡 요약: ${activeSheet.summary}`,
      '',
      '📋 [구간 · 강약 · 코드 · 세션 메모]'
    ];
    (activeSheet.sections || []).forEach((s) => {
      const bars = '■'.repeat(s.dynamics || 1) + '□'.repeat(5 - (s.dynamics || 1));
      const chStr = Array.isArray(s.chords) && s.chords.length ? ` | 코드: ${s.chords.map((c) => transposeChordLabel(c, diff)).join('-')}` : '';
      lines.push(`[${s.code}] ${fmtTime(s.startSec)}~${fmtTime(s.endSec)} | 강약 ${bars}${chStr}`);
      lines.push(`  - ${s.title}`);
      if (s.memos?.length) lines.push(`  - 세션: ${s.memos.join(' / ')}`);
    });
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      notify?.('찬양팀 단톡방 공유용 콘티(코드·강약·세션 포함) 복사 완료!');
    } catch (_) {
      notify?.('복사에 실패했습니다.');
    }
  };

  const handleExportContiCardPng = () => {
    if (!activeSheet) return;
    const secs = activeSheet.sections || [];
    const W = 1080;
    const H = Math.max(1180, 560 + secs.length * 145);
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#F5F1EA'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#B45309'; ctx.font = 'bold 26px sans-serif';
    ctx.fillText('HAESUNG WORSHIP CONTI · 송폼 & 세션 디렉팅', 64, 84);
    ctx.fillStyle = '#18181B'; ctx.font = '900 50px sans-serif';
    ctx.fillText(activeSheet.title || '찬양 콘티', 64, 152);

    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(64, 190, W - 128, 220, 28); ctx.fill();
    let bx = 96, by = 248;
    secs.forEach((s) => {
      const tw = Math.max(66, s.code.length * 22 + 34);
      if (bx + tw > W - 96) { bx = 96; by += 52; }
      ctx.fillStyle = s.color === 'amber' ? '#FEF3C7' : s.color === 'emerald' ? '#DCFCE7' : s.color === 'teal' ? '#CCFBF1' : '#E0F2FE';
      ctx.beginPath(); ctx.roundRect(bx, by - 30, tw, 40, 10); ctx.fill();
      ctx.fillStyle = '#1E293B'; ctx.font = '800 22px sans-serif';
      ctx.fillText(s.code, bx + 16, by - 2);
      bx += tw + 12;
    });

    ctx.fillStyle = '#71717A'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText('원곡 키 / 팀 악보', 96, 344); ctx.fillText('BPM', 460, 344); ctx.fillText('박자', 740, 344);
    ctx.fillStyle = '#18181B'; ctx.font = '900 34px sans-serif';
    ctx.fillText(`${activeSheet.originalKey} → ${activeSheet.teamKey}`, 96, 386);
    ctx.fillText(`${activeSheet.bpm}`, 460, 386);
    ctx.fillText(`${activeSheet.timeSig}`, 740, 386);

    let y = 450;
    secs.forEach((s) => {
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(64, y, W - 128, 126, 22); ctx.fill();
      ctx.fillStyle = s.color === 'amber' ? '#FEF3C7' : s.color === 'emerald' ? '#DCFCE7' : '#E0F2FE';
      ctx.beginPath(); ctx.roundRect(92, y + 20, 84, 34, 8); ctx.fill();
      ctx.fillStyle = '#1E293B'; ctx.font = '800 20px sans-serif'; ctx.fillText(s.code, 108, y + 44);
      ctx.fillStyle = '#71717A'; ctx.font = '600 20px monospace'; ctx.fillText(`${fmtTime(s.startSec)} ~ ${fmtTime(s.endSec)}`, 192, y + 44);
      for (let d = 0; d < 5; d++) {
        ctx.fillStyle = d < (s.dynamics || 1) ? '#C26345' : '#E5E1D8';
        ctx.beginPath(); ctx.roundRect(W - 220 + d * 24, y + 24, 16, 24, 4); ctx.fill();
      }
      ctx.fillStyle = '#18181B'; ctx.font = '800 24px sans-serif'; ctx.fillText(String(s.title || '').slice(0, 36), 92, y + 82);
      ctx.fillStyle = '#52525B'; ctx.font = '500 18px sans-serif'; ctx.fillText((s.memos || []).join('   ·   ').slice(0, 62), 92, y + 110);
      y += 142;
    });

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `콘티_${(activeSheet.title || '찬양').replace(/[^\w가-힣\s-]/g, '')}.png`;
    a.click();
    notify?.('고화질 콘티 요약 카드(PNG) 다운로드 완료!');
  };

  if (!activeSheet) return null;

  const isField = theme?.id === 'field';
  const origKeyIdx = NOTE_NAMES.indexOf(String(activeSheet.originalKey || 'C').replace('m', ''));
  const teamKeyIdx = NOTE_NAMES.indexOf(String(activeSheet.teamKey || 'C').replace('m', ''));
  const transposeDiff = origKeyIdx >= 0 && teamKeyIdx >= 0 ? ((teamKeyIdx - origKeyIdx + 18) % 12) - 6 : 0;

  return (
    <div className="h-full max-w-[1520px] mx-auto flex flex-col gap-3 overflow-hidden">
      <audio
        ref={audioRef}
        src={audioUrl || undefined}
        onTimeUpdate={(e) => {
          const cur = e.currentTarget.currentTime;
          setAudioTime(cur);
          if (loopSecObj && cur >= loopSecObj.endSec) {
            e.currentTarget.currentTime = loopSecObj.startSec;
          }
        }}
        onEnded={() => setAudioPlaying(false)}
      />
      <input ref={audioInputRef} type="file" accept="audio/*" className="hidden" onChange={(e) => { handleUploadAudio(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={scoreInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadScore(e.target.files?.[0]); e.target.value = ''; }} />

      {/* 상단 액션 바 */}
      <section className={`shrink-0 p-2.5 sm:p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${theme.panelBg}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={analyzing}
            onClick={() => audioInputRef.current?.click()}
            className={`h-8 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60 ${theme.btnAccent}`}
          >
            {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileAudio className="w-3.5 h-3.5" />}
            <span>{analyzing ? 'DSP 분석 중...' : '음원(MP3/WAV) 분석'}</span>
          </button>

          <button
            type="button"
            onClick={() => scoreInputRef.current?.click()}
            className={`h-8 px-3 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${theme.btnNeutral}`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>{scoreFileName ? `악보 (${slicedStaves.length}단)` : '악보 자동 분리'}</span>
          </button>

          <div className={`inline-flex p-0.5 rounded-lg border text-[10.5px] font-bold ${theme.subPanelBg}`}>
            <button type="button" onClick={() => setRightTab('timeline')} className={`h-7 px-2.5 rounded-md cursor-pointer whitespace-nowrap ${rightTab === 'timeline' ? theme.btnActiveTab : theme.btnInactiveTab}`}>
              송폼 · 세션 메모
            </button>
            <button type="button" onClick={() => setRightTab('slicer')} className={`h-7 px-2.5 rounded-md cursor-pointer whitespace-nowrap ${rightTab === 'slicer' ? theme.btnActiveTab : theme.btnInactiveTab}`}>
              악보 단 분리 ({slicedStaves.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              const fresh = { ...createSampleContiSheet(), id: `conti_${Date.now()}`, title: '새 찬양 콘티' };
              setSheets((prev) => [fresh, ...prev]);
              setActiveSheetId(fresh.id);
              notify?.('새 콘티 시트를 생성했습니다.');
            }}
            className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${theme.btnNeutral}`}
          >
            <Plus className="w-3.5 h-3.5" /> 새 곡
          </button>
          <button type="button" onClick={handleCopyKakaoText} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${theme.btnNeutral}`}>
            <Copy className="w-3.5 h-3.5" /> 단톡방 복사
          </button>
          <button type="button" onClick={handleExportContiCardPng} className={`h-8 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${theme.btnAccent}`}>
            <Download className="w-3.5 h-3.5" /> PNG 카드
          </button>
        </div>
      </section>

      {/* 본체 2단 균형 분할 (데스크톱: 독립 스크롤로 좌측 공백/박스 늘어남 0%) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-3.5 overflow-y-auto xl:overflow-hidden">
        {/* 좌측 5열: 송폼 요약 + Moises 스타일 연습 데크 */}
        <div className="xl:col-span-5 xl:h-full xl:overflow-y-auto overscroll-contain space-y-3 pr-0.5">
          {sheets.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-sb">
              {sheets.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => setActiveSheetId(sh.id)}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    sh.id === activeSheet.id ? theme.btnAccent : theme.btnNeutral
                  }`}
                >
                  {sh.title}
                </button>
              ))}
            </div>
          )}

          <section className={`p-3.5 rounded-2xl border space-y-3 ${theme.panelBg}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[10.5px] font-mono font-black tracking-wider inline-flex items-center gap-1.5 ${theme.accentText}`}>
                <Sparkles className="w-3.5 h-3.5" /> SONGFORM & KEY TRANSPOSE
              </span>
              {sheets.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = sheets.filter((x) => x.id !== activeSheet.id);
                    setSheets(next); setActiveSheetId(next[0]?.id || '');
                  }}
                  className={`text-[10.5px] inline-flex items-center gap-0.5 cursor-pointer ${theme.textMuted} hover:text-red-400`}
                >
                  <Trash2 className="w-3 h-3" /> 삭제
                </button>
              )}
            </div>

            <input
              type="text"
              value={activeSheet.title}
              onChange={(e) => updateSheet({ title: e.target.value })}
              placeholder="찬양 곡 제목"
              className={`w-full h-9 px-3 rounded-xl border text-[14px] font-black outline-none ${theme.inputBg}`}
            />

            <div className="flex flex-wrap gap-1.5">
              {(activeSheet.sections || []).map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleSeekToSection(sec, false)}
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-black cursor-pointer hover:scale-105 transition-transform ${
                    BADGE_COLOR_CLS[sec.color] || BADGE_COLOR_CLS.sky
                  } ${loopSectionId === sec.id ? 'ring-2 ring-white' : ''}`}
                >
                  {sec.code}
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              value={activeSheet.summary}
              onChange={(e) => updateSheet({ summary: e.target.value })}
              className={`w-full p-2.5 rounded-xl border text-[11.5px] leading-relaxed outline-none resize-none ${theme.inputBg}`}
            />

            <div className={`grid grid-cols-3 gap-2 pt-2 border-t ${theme.border}`}>
              <div className={`p-2 rounded-xl border space-y-1 ${theme.subPanelBg}`}>
                <span className={`text-[9.5px] font-bold block ${theme.textMuted}`}>원곡 → 팀 악보</span>
                <div className="flex items-center gap-1">
                  <select value={activeSheet.originalKey} onChange={(e) => updateSheet({ originalKey: e.target.value })} className={`w-1/2 h-7 px-1 rounded border text-[11.5px] font-mono font-black outline-none ${theme.inputBg}`}>
                    {NOTE_NAMES.map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                  <select value={activeSheet.teamKey} onChange={(e) => updateSheet({ teamKey: e.target.value })} className={`w-1/2 h-7 px-1 rounded border text-[11.5px] font-mono font-black outline-none ${theme.inputBg}`}>
                    {NOTE_NAMES.map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
                <span className={`text-[9.5px] font-bold block truncate ${theme.accentText}`}>
                  {transposeDiff !== 0 ? `${transposeDiff > 0 ? '+' : ''}${transposeDiff}반음 이조` : '원곡 동일'}
                </span>
              </div>

              <div className={`p-2 rounded-xl border space-y-1 ${theme.subPanelBg}`}>
                <span className={`text-[9.5px] font-bold block ${theme.textMuted}`}>BPM</span>
                <input
                  type="number" min={40} max={180} value={activeSheet.bpm}
                  onChange={(e) => updateSheet({ bpm: Math.max(40, Math.min(180, Number(e.target.value) || 68)) })}
                  className={`w-full h-7 px-2 rounded border text-[13px] font-mono font-black outline-none ${theme.inputBg}`}
                />
                <span className={`text-[9.5px] block truncate ${theme.textMuted}`}>자동 감지</span>
              </div>

              <div className={`p-2 rounded-xl border space-y-1 ${theme.subPanelBg}`}>
                <span className={`text-[9.5px] font-bold block ${theme.textMuted}`}>박자</span>
                <select value={activeSheet.timeSig} onChange={(e) => updateSheet({ timeSig: e.target.value })} className={`w-full h-7 px-1.5 rounded border text-[12px] font-mono font-black outline-none ${theme.inputBg}`}>
                  <option value="4/4">4/4</option><option value="6/8">6/8</option><option value="3/4">3/4</option><option value="12/8">12/8</option>
                </select>
                <span className={`text-[9.5px] block ${theme.textMuted}`}>총 {fmtTime(activeSheet.duration)}</span>
              </div>
            </div>
          </section>

          {/* Moises 스타일 실시간 연습 데크 (파형 + 속도 + 구간 루프 + 보컬 MR/밴드 분리 필터) */}
          <section className={`p-3.5 rounded-2xl border space-y-2.5 ${theme.panelBg}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[10.5px] font-mono font-black tracking-wider ${theme.textPrimary}`}>
                PRACTICE STEM-EQ & LOOP DECK
              </span>
              {loopSecObj && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[9.5px] font-mono font-black">
                  LOOP: {loopSecObj.code}
                </span>
              )}
            </div>

            {audioUrl ? (
              <div className={`p-3 rounded-xl border space-y-2.5 ${theme.oledBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={handleToggleAudioPlay}
                    className={`h-7 px-3 rounded-md font-black inline-flex items-center gap-1 cursor-pointer ${
                      audioPlaying ? 'bg-red-500 text-white' : 'bg-emerald-500 text-black'
                    }`}
                  >
                    {audioPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                    <span>{audioPlaying ? 'PAUSE' : 'PLAY'}</span>
                  </button>

                  {/* 속도 조절 */}
                  <div className="inline-flex items-center gap-0.5 bg-white/5 p-0.5 rounded-md">
                    {[0.75, 0.85, 1.0, 1.15].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setPlaybackRate(r)}
                        className={`h-6 px-1.5 rounded text-[9.5px] font-bold cursor-pointer ${
                          playbackRate === r ? 'bg-amber-400 text-black' : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {r}x
                      </button>
                    ))}
                  </div>

                  <span className="text-amber-300 font-bold">
                    {fmtTime(audioTime)} / {fmtTime(activeSheet.duration)}
                  </span>
                </div>

                {/* 파형 + 선택 루프 구간 하이라이트 */}
                <div
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    if (audioRef.current && activeSheet.duration > 0) {
                      audioRef.current.currentTime = ratio * activeSheet.duration;
                      setAudioTime(ratio * activeSheet.duration);
                    }
                  }}
                  className="h-14 relative flex items-end gap-[2px] cursor-pointer pt-1"
                  title="파형을 클릭해 원하는 시점으로 이동"
                >
                  {loopSecObj && activeSheet.duration > 0 && (
                    <div
                      style={{
                        left: `${(loopSecObj.startSec / activeSheet.duration) * 100}%`,
                        width: `${((loopSecObj.endSec - loopSecObj.startSec) / activeSheet.duration) * 100}%`
                      }}
                      className="absolute inset-y-0 bg-amber-400/18 border-x border-amber-400/70 pointer-events-none"
                    />
                  )}
                  {(activeSheet.waveformPeaks || []).map((pk, idx, arr) => {
                    const ratio = idx / Math.max(1, arr.length);
                    const passed = activeSheet.duration > 0 && ratio <= audioTime / activeSheet.duration;
                    return (
                      <span
                        key={idx}
                        style={{
                          height: `${Math.max(10, Math.round(pk * 100))}%`,
                          backgroundColor: passed ? theme.accentHex : '#3F4451'
                        }}
                        className="flex-1 rounded-t-[1px]"
                      />
                    );
                  })}
                </div>

                {/* 실시간 보컬 MR / 스템 EQ 분리 버튼 */}
                <div className="grid grid-cols-4 gap-1 text-[10px] font-bold">
                  {[
                    { id: 'full', label: '원곡 전체' },
                    { id: 'mr_vocal_cut', label: 'MR (보컬감쇄)' },
                    { id: 'vocal_focus', label: '보컬 집중' },
                    { id: 'rhythm_bass', label: '리듬·베이스' }
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        ensureStemAudioGraph();
                        setStemFocus(st.id);
                      }}
                      className={`h-7 rounded-md border cursor-pointer truncate px-1 ${
                        stemFocus === st.id
                          ? 'bg-amber-400 border-amber-300 text-black font-black'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className={`p-4 rounded-xl border border-dashed text-center space-y-2 ${theme.subPanelBg}`}>
                <p className={`text-[11px] leading-relaxed ${theme.textMuted}`}>
                  상단 <strong>[음원(MP3/WAV) 분석]</strong>으로 찬양 음원을 올리면<br />
                  실시간 파형 · 구간별 코드 · MR(보컬 감쇄) · 속도 조절 · A-B 루프가 활성화됩니다.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* 우측 7열: 탭 전환 — (A) 송폼·강약·코드·세션 타임라인 | (B) A4 악보 오선 단 자동 분리 */}
        <div className="xl:col-span-7 xl:h-full xl:overflow-y-auto overscroll-contain pr-0.5">
          {rightTab === 'timeline' ? (
            <section className={`p-3.5 rounded-2xl border space-y-3 ${theme.panelBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-[11.5px] font-mono font-black tracking-wider ${theme.textPrimary}`}>
                  구간 · 강약(1~5) · 감지 코드 · 세션 메모
                </span>
                <div className="flex items-center gap-1 flex-wrap">
                  {BADGE_PRESETS.slice(0, 6).map((bp) => (
                    <button
                      key={bp.code}
                      type="button"
                      onClick={() => {
                        const prevEnd = activeSheet.sections?.[activeSheet.sections.length - 1]?.endSec || 0;
                        updateSheet({
                          sections: [
                            ...(activeSheet.sections || []),
                            {
                              id: `sec_${Date.now()}`,
                              code: bp.code,
                              color: bp.color,
                              startSec: prevEnd,
                              endSec: prevEnd + 32,
                              dynamics: bp.code.startsWith('C') ? 4 : bp.code === 'O' ? 1 : 2,
                              chords: [activeSheet.originalKey || 'C'],
                              title: `${bp.label} 구간 편곡 디렉팅`,
                              memos: ['건반 · 코드 보이싱']
                            }
                          ]
                        });
                      }}
                      className={`h-6 px-2 rounded-md border text-[10px] font-mono font-black cursor-pointer ${theme.btnNeutral}`}
                    >
                      + {bp.code}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {(activeSheet.sections || []).map((sec) => {
                  const isPlayingHere = audioPlaying && audioTime >= sec.startSec && audioTime < sec.endSec;
                  const isLooping = loopSectionId === sec.id;
                  const dyn = sec.dynamics || 1;
                  return (
                    <div
                      key={sec.id}
                      style={isPlayingHere || isLooping ? { borderColor: theme.accentHex } : undefined}
                      className={`p-3 rounded-xl border space-y-2 transition-all ${
                        isField ? 'bg-[#FFFFFF] border-[#D4D4CC]' : theme.subPanelBg
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <select
                            value={sec.code}
                            onChange={(e) => {
                              const found = BADGE_PRESETS.find((b) => b.code === e.target.value);
                              updateSection(sec.id, { code: e.target.value, color: found?.color || sec.color });
                            }}
                            className={`h-7 px-2 rounded-lg border text-[11px] font-mono font-black outline-none cursor-pointer ${
                              BADGE_COLOR_CLS[sec.color] || BADGE_COLOR_CLS.sky
                            }`}
                          >
                            {BADGE_PRESETS.map((b) => (
                              <option key={b.code} value={b.code} className="bg-[#141518] text-white">{b.code}</option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => handleSeekToSection(sec, false)}
                            className={`text-[11px] font-mono font-bold hover:underline cursor-pointer ${theme.textMuted}`}
                          >
                            {fmtTime(sec.startSec)} ~ {fmtTime(sec.endSec)}
                          </button>

                          {/* 자동 추출 + 팀 키 자동 이조된 코드 칩 */}
                          {Array.isArray(sec.chords) && sec.chords.length > 0 && (
                            <div className="inline-flex items-center gap-1">
                              {sec.chords.map((ch, cIdx) => (
                                <span key={cIdx} className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-black border ${theme.oledBg} text-amber-300`}>
                                  {transposeChordLabel(ch, transposeDiff)}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-1" title="구간 강약(1~5)">
                            {[1, 2, 3, 4, 5].map((lv) => (
                              <button
                                key={lv}
                                type="button"
                                onClick={() => updateSection(sec.id, { dynamics: lv })}
                                style={{ backgroundColor: lv <= dyn ? '#C96846' : isField ? '#E3E1D8' : '#252932' }}
                                className="w-2 h-4 rounded-[2px] cursor-pointer"
                              />
                            ))}
                          </div>

                          {audioUrl && (
                            <button
                              type="button"
                              onClick={() => handleSeekToSection(sec, true)}
                              className={`h-7 px-2 rounded-lg border text-[10px] font-black inline-flex items-center gap-1 cursor-pointer ${
                                isLooping ? theme.btnAccent : theme.btnNeutral
                              }`}
                              title="이 구간만 무한 반복 연습"
                            >
                              <Repeat className="w-3 h-3" /> 루프
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onApplySectionToMixer?.({ bpm: activeSheet.bpm, teamKey: activeSheet.teamKey, section: sec })}
                            className={`h-7 px-2.5 rounded-lg border text-[10px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${theme.btnNeutral}`}
                          >
                            <Sliders className="w-3 h-3" /> 믹서 연동
                          </button>

                          <button
                            type="button"
                            onClick={() => updateSheet({ sections: (activeSheet.sections || []).filter((x) => x.id !== sec.id) })}
                            className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${theme.btnNeutral} hover:text-red-400`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={sec.title}
                        onChange={(e) => updateSection(sec.id, { title: e.target.value })}
                        className={`w-full bg-transparent text-[13px] font-black outline-none ${theme.textPrimary}`}
                      />

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(sec.memos || []).map((memo, mIdx) => (
                          <span
                            key={mIdx}
                            className={`px-2 py-0.5 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 ${
                              isField ? 'bg-[#F4F3EE] border-[#D8D6CD] text-[#45474D]' : 'bg-[#181B22] border-[#2A2F3B] text-zinc-300'
                            }`}
                          >
                            <Music className="w-2.5 h-2.5 opacity-60 shrink-0" />
                            <span>{memo}</span>
                            <button type="button" onClick={() => updateSection(sec.id, { memos: (sec.memos || []).filter((_, i) => i !== mIdx) })} className="opacity-50 hover:text-red-400 cursor-pointer">
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>
                        ))}

                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            value={newMemoInputs[sec.id] || ''}
                            onChange={(e) => setNewMemoInputs((p) => ({ ...p, [sec.id]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && (newMemoInputs[sec.id] || '').trim()) {
                                updateSection(sec.id, { memos: [...(sec.memos || []), newMemoInputs[sec.id].trim()] });
                                setNewMemoInputs((p) => ({ ...p, [sec.id]: '' }));
                              }
                            }}
                            placeholder="+ 세션 메모..."
                            className={`h-6 px-2 rounded-md border text-[10.5px] outline-none w-36 ${theme.inputBg}`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const val = (newMemoInputs[sec.id] || '').trim();
                              if (!val) return;
                              updateSection(sec.id, { memos: [...(sec.memos || []), val] });
                              setNewMemoInputs((p) => ({ ...p, [sec.id]: '' }));
                            }}
                            className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer ${theme.btnNeutral}`}
                          >
                            추가
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            /* TAB B: A4 악보 수평 투영 자동 오선 단(System) 분리 & 예배 자막 스튜디오 전송 */
            <section className={`p-3.5 rounded-2xl border space-y-3 ${theme.panelBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className={`text-[12px] font-mono font-black block ${theme.textPrimary}`}>
                    A4 악보 오선 단(System) 자동 분리 & 슬라이드 전송
                  </span>
                  <span className={`text-[10.5px] ${theme.textMuted}`}>
                    여백을 픽셀 분석해 오선 단마다 자동 크롭하고 예배 자막 스튜디오로 바로 보냅니다.
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scoreInputRef.current?.click()}
                    className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`}
                  >
                    <FileImage className="w-3.5 h-3.5" /> 악보 이미지 선택
                  </button>
                  {slicedStaves.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSendSlicesToWorshipLive}
                      className={`h-7 px-3 rounded-lg border text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer ${theme.btnAccent}`}
                    >
                      <Monitor className="w-3.5 h-3.5" /> 예배 자막으로 전송 ({slicedStaves.length}장)
                    </button>
                  )}
                </div>
              </div>

              {scoreRawUrl && (
                <div className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] ${theme.subPanelBg}`}>
                  <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                    <span className={`font-bold whitespace-nowrap ${theme.textMuted}`}>단 분리 민감도</span>
                    <input
                      type="range"
                      min={5}
                      max={45}
                      value={Math.round(sliceSensitivity * 1000)}
                      onChange={(e) => {
                        const v = Number(e.target.value) / 1000;
                        setSliceSensitivity(v);
                        runScoreSlicer(scoreRawUrl, v);
                      }}
                      className="hms-slider flex-1"
                    />
                    <span className="font-mono text-[10px] w-10 text-right">{Math.round(sliceSensitivity * 1000)}</span>
                  </div>
                  <span className={`text-[10.5px] font-mono font-black ${theme.accentText}`}>
                    {slicingScore ? '분석 중...' : `${slicedStaves.length}개 오선 단 감지`}
                  </span>
                </div>
              )}

              {slicedStaves.length === 0 ? (
                <div className={`p-10 rounded-xl border border-dashed text-center space-y-3 ${theme.subPanelBg}`}>
                  <Scissors className={`w-7 h-7 mx-auto opacity-50 ${theme.textMuted}`} />
                  <p className={`text-[12px] font-bold ${theme.textMuted}`}>
                    찬양 악보 이미지(PNG/JPG)를 올리면 오선 단별로 자동 절단해 드립니다.
                  </p>
                  <button type="button" onClick={() => scoreInputRef.current?.click()} className={`h-9 px-4 rounded-xl border text-[11.5px] font-black cursor-pointer ${theme.btnAccent}`}>
                    악보 이미지 불러오기
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {slicedStaves.map((st, idx) => (
                    <div key={st.id} className={`p-2.5 rounded-xl border space-y-2 ${theme.subPanelBg}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10.5px] font-mono font-black text-zinc-400">#{idx + 1}단</span>
                          <select
                            value={st.sectionCode}
                            onChange={(e) =>
                              setSlicedStaves((prev) => prev.map((x) => (x.id === st.id ? { ...x, sectionCode: e.target.value } : x)))
                            }
                            className={`h-6 px-1.5 rounded border text-[10.5px] font-mono font-black outline-none ${theme.inputBg}`}
                          >
                            {BADGE_PRESETS.map((b) => <option key={b.code} value={b.code}>{b.code}</option>)}
                          </select>
                          <input
                            type="text"
                            value={st.memo}
                            onChange={(e) =>
                              setSlicedStaves((prev) => prev.map((x) => (x.id === st.id ? { ...x, memo: e.target.value } : x)))
                            }
                            placeholder="이 단의 세션/가사 메모..."
                            className={`h-6 px-2 rounded border text-[10.5px] outline-none w-48 ${theme.inputBg}`}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setSlicedStaves((prev) => prev.filter((x) => x.id !== st.id))}
                          className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer ${theme.btnNeutral} hover:text-red-400`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <img src={st.imageUrl} alt={`악보 ${idx + 1}단`} className="w-full rounded-lg border border-black/15 bg-white object-contain max-h-[160px]" />
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
