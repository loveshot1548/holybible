// src/components/MusicMediaSheetDeck.js
// 해성교회 뮤직 스튜디오 v7.5 — 유튜브 데크 · 로컬 MP3/WAV DSP 데크 · 악보/코드 AI 추출 → 704샘플 실제 밴드 연주
import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Loader2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
  Video,
  Volume2
} from 'lucide-react';
import {
  NOTE_NAMES,
  CHORD_LIBRARY,
  formatChordName,
  analyzeAudioFileForConti
} from '../audio/WorshipAudioEngine';

const NOTE_SEMITONE_MAP = {
  C: 0, 'B#': 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4,
  F: 5, 'E#': 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11
};

const WORSHIP_SHEET_TEMPLATES = [
  {
    id: 'grace',
    title: '은혜 (내가 누려왔던 모든 것들이)',
    keyOffset: 7, // G
    bpm: 68,
    text: '| G | D/F# | Em7 | D |\n| C2 | G/B | Am7 | Dsus4 |\n| G | D/F# | Em7 | Bm7 |\n| C2 | D | G | G |'
  },
  {
    id: 'shepherd',
    title: '여호와는 나의 목자시니',
    keyOffset: 5, // F
    bpm: 72,
    text: '| F | C/E | Dm7 | Bb2 |\n| F | C | Bb2 | Csus4 |\n| Dm7 | Bb2 | F | C |\n| Gm7 | C | F | F |'
  },
  {
    id: 'come_again',
    title: '주님 다시 오실 때까지',
    keyOffset: 2, // D
    bpm: 70,
    text: '| D | A/C# | Bm7 | F#m7 |\n| G | D/F# | Em7 | A |\n| G | A | F#m7 | Bm7 |\n| Em7 | A | D | D |'
  },
  {
    id: 'kids_jesus',
    title: '유치부 · 예수 사랑하심은 (율동)',
    keyOffset: 0, // C
    bpm: 118,
    text: '| C | C | F | C |\n| C | Am7 | Dm7 | G |\n| C | F | C | G |\n| C | F | G | C |'
  }
];

function extractYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

function parseChordTokenToDegree(token, keyOffset) {
  const clean = String(token || '').trim().replace(/[()[\]|]/g, '');
  const m = clean.match(/^([A-G][#b]?)(m|min|maj|dim|aug|sus|add|M)?([0-9]*)?(?:\/([A-G][#b]?))?$/i);
  if (!m) return null;
  const rootStr = m[1][0].toUpperCase() + (m[1][1] || '');
  const rootPc = NOTE_SEMITONE_MAP[rootStr];
  if (rootPc === undefined) return null;
  const bassStr = m[4] ? m[4][0].toUpperCase() + (m[4][1] || '') : '';
  const bassPc = bassStr ? NOTE_SEMITONE_MAP[bassStr] : undefined;
  const interval = ((rootPc - keyOffset) % 12 + 12) % 12;
  const bassInterval = bassPc !== undefined ? ((bassPc - keyOffset) % 12 + 12) % 12 : interval;

  if (interval === 0 && bassInterval === 4) return { raw: clean, degree: 'I/3' };
  if ((interval === 5 || interval === 7) && bassInterval === 7 && /sus/i.test(clean)) return { raw: clean, degree: 'IV/5' };
  if (interval === 0) return { raw: clean, degree: 'I' };
  if (interval === 2) return { raw: clean, degree: 'ii' };
  if (interval === 4) return { raw: clean, degree: 'iii' };
  if (interval === 5) return { raw: clean, degree: 'IV' };
  if (interval === 7) return { raw: clean, degree: 'V' };
  if (interval === 9) return { raw: clean, degree: 'vi' };
  if (interval === 10) return { raw: clean, degree: 'bVII' };
  return { raw: clean, degree: interval <= 3 ? 'ii' : interval <= 6 ? 'IV' : 'V' };
}

function parseChordTextChart(text, fallbackKeyOffset = 0) {
  const tokens = String(text || '')
    .split(/[\s|,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);

  // 첫 번째 유효 코드에서 키 자동 추정
  let detectedKey = fallbackKeyOffset;
  for (const tk of tokens) {
    const m = tk.match(/^([A-G][#b]?)/);
    if (m) {
      const rootStr = m[1][0].toUpperCase() + (m[1][1] || '');
      if (NOTE_SEMITONE_MAP[rootStr] !== undefined) {
        detectedKey = NOTE_SEMITONE_MAP[rootStr];
        break;
      }
    }
  }

  const bars = [];
  tokens.forEach((tk) => {
    const parsed = parseChordTokenToDegree(tk, detectedKey);
    if (parsed) bars.push(parsed);
  });
  return { detectedKey, bars };
}

function formatSec(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export default function MusicMediaSheetDeck({
  engineRef,
  bpm,
  setBpm,
  keyOffset,
  setKeyOffset,
  tracks,
  drumGrid,
  onApplyProgressionToMixer,
  onSendYoutubeToVj,
  onPushToBroadcast,
  theme,
  notify
}) {
  const [subTab, setSubTab] = useState('media'); // 'media' | 'sheet'

  // [1] 유튜브 데크
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytStartSec, setYtStartSec] = useState(0);
  const [ytLoopOn, setYtLoopOn] = useState(false);
  const ytId = extractYoutubeId(ytUrl);

  // [2] 로컬 MP3/WAV DSP 데크 (WorshipAudioEngine WebAudio 컨텍스트 직결)
  const [audioFileUrl, setAudioFileUrl] = useState('');
  const [audioFileName, setAudioFileName] = useState('');
  const [audioAnalyzing, setAudioAnalyzing] = useState(false);
  const [audioMeta, setAudioMeta] = useState(null);
  const [deckPlaying, setDeckPlaying] = useState(false);
  const [deckTime, setDeckTime] = useState(0);
  const [deckDuration, setDeckDuration] = useState(0);
  const [deckRate, setDeckRate] = useState(1.0);
  const [deckTranspose, setDeckTranspose] = useState(0);
  const [deckEq, setDeckEq] = useState({ low: 0, mid: 0, high: 0 });
  const [deckVocalMr, setDeckVocalMr] = useState(false);
  const [deckDucking, setDeckDucking] = useState(false);
  const [deckVol, setDeckVol] = useState(0.9);

  const deckAudioRef = useRef(null);
  const deckNodesRef = useRef(null);
  const waveCanvasRef = useRef(null);

  // [3] 악보 · 코드 추출 → 704샘플 실제 밴드 연주 데크
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState('');
  const [sheetTitle, setSheetTitle] = useState(WORSHIP_SHEET_TEMPLATES[0].title);
  const [sheetChordText, setSheetChordText] = useState(WORSHIP_SHEET_TEMPLATES[0].text);
  const [sheetBpm, setSheetBpm] = useState(WORSHIP_SHEET_TEMPLATES[0].bpm);
  const [sheetKey, setSheetKey] = useState(WORSHIP_SHEET_TEMPLATES[0].keyOffset);
  const [parsedBars, setParsedBars] = useState(() => parseChordTextChart(WORSHIP_SHEET_TEMPLATES[0].text, WORSHIP_SHEET_TEMPLATES[0].keyOffset).bars);
  const [sheetPlaying, setSheetPlaying] = useState(false);
  const [sheetPlayBarIdx, setSheetPlayBarIdx] = useState(-1);
  const sheetTimerRef = useRef(null);
  const sheetPlayStateRef = useRef({ bars: parsedBars, bpm: sheetBpm, key: sheetKey, tracks, drumGrid });
  sheetPlayStateRef.current = { bars: parsedBars, bpm: sheetBpm, key: sheetKey, tracks, drumGrid };

  // 파형 캔버스 렌더링
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#090A0D';
    ctx.fillRect(0, 0, W, H);

    const peaks = audioMeta?.waveformPeaks || [];
    const progress = deckDuration > 0 ? deckTime / deckDuration : 0;
    if (peaks.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, H / 2 - 1, W, 2);
      return;
    }
    const barW = W / peaks.length;
    peaks.forEach((p, idx) => {
      const h = Math.max(4, p * (H - 12));
      const x = idx * barW;
      const ratio = idx / peaks.length;
      ctx.fillStyle = ratio <= progress ? theme.accentHex : 'rgba(148,163,184,0.35)';
      ctx.fillRect(x, (H - h) / 2, Math.max(1.5, barW - 1), h);
    });
  }, [audioMeta, deckTime, deckDuration, theme.accentHex]);

  // 로컬 오디오 엘리먼트를 기존 WorshipAudioEngine 컨텍스트 DSP 체인에 연결
  const ensureDeckDspWired = () => {
    const el = deckAudioRef.current;
    if (!el || deckNodesRef.current) return;
    try {
      const g = engineRef.current?.ensureContext?.();
      if (!g?.ctx) return;
      const ctx = g.ctx;
      const src = ctx.createMediaElementSource(el);
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 180;
      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 1200;
      mid.Q.value = 1.0;
      const high = ctx.createBiquadFilter();
      high.type = 'highshelf';
      high.frequency.value = 4800;

      // Mid-Side 보컬 감쇄 (MR)용 2경로: Normal vs Side(L-R)
      const normalGain = ctx.createGain();
      normalGain.gain.value = 1;
      const mrGain = ctx.createGain();
      mrGain.gain.value = 0;

      const splitter = ctx.createChannelSplitter(2);
      const invR = ctx.createGain();
      invR.gain.value = -1;
      const sideSum = ctx.createGain();
      sideSum.gain.value = 0.85;
      const merger = ctx.createChannelMerger(2);

      const outGain = ctx.createGain();
      outGain.gain.value = deckVol;

      src.connect(low);
      low.connect(mid);
      mid.connect(high);

      high.connect(normalGain);
      normalGain.connect(outGain);

      high.connect(splitter);
      splitter.connect(sideSum, 0);
      splitter.connect(invR, 1);
      invR.connect(sideSum);
      sideSum.connect(merger, 0, 0);
      sideSum.connect(merger, 0, 1);
      merger.connect(mrGain);
      mrGain.connect(outGain);

      // 엔진의 마스터/애널라이저로 직결되어 VJ 캔버스가 로컬 MP3에도 실시간 반응!
      const targetDest = engineRef.current?.masterGain || ctx.destination;
      outGain.connect(targetDest);

      deckNodesRef.current = { ctx, low, mid, high, normalGain, mrGain, outGain };
    } catch (_) {}
  };

  // DSP 파라미터 실시간 동기화
  useEffect(() => {
    const el = deckAudioRef.current;
    if (el) {
      const pitchRatio = Math.pow(2, deckTranspose / 12);
      el.playbackRate = Math.max(0.5, Math.min(2.0, deckRate * pitchRatio));
      if ('preservesPitch' in el) el.preservesPitch = deckTranspose === 0;
    }
    const n = deckNodesRef.current;
    if (!n?.ctx) return;
    const now = n.ctx.currentTime;
    n.low.gain.setTargetAtTime(deckEq.low, now, 0.04);
    n.mid.gain.setTargetAtTime(deckEq.mid, now, 0.04);
    n.high.gain.setTargetAtTime(deckEq.high, now, 0.04);
    n.normalGain.gain.setTargetAtTime(deckVocalMr ? 0 : 1, now, 0.04);
    n.mrGain.gain.setTargetAtTime(deckVocalMr ? 1 : 0, now, 0.04);
    const duckMul = deckDucking ? 0.22 : 1.0;
    n.outGain.gain.setTargetAtTime(Math.max(0, Math.min(1.2, deckVol * duckMul)), now, 0.06);
  }, [deckRate, deckTranspose, deckEq, deckVocalMr, deckDucking, deckVol]);

  const handleLoadLocalAudio = async (file) => {
    if (!file) return;
    if (audioFileUrl) {
      try { URL.revokeObjectURL(audioFileUrl); } catch (_) {}
    }
    const url = URL.createObjectURL(file);
    setAudioFileUrl(url);
    setAudioFileName(file.name);
    setDeckPlaying(false);
    setDeckTime(0);
    setAudioAnalyzing(true);
    try {
      const meta = await analyzeAudioFileForConti(file);
      setAudioMeta(meta);
      notify?.(`[${file.name}] 자동 분석 완료 (${meta.bpm} BPM · Key ${meta.originalKeyLabel})`);
    } catch (_) {
      setAudioMeta(null);
      notify?.(`[${file.name}] 오디오 로드 완료`);
    } finally {
      setAudioAnalyzing(false);
    }
  };

  const toggleDeckPlay = () => {
    const el = deckAudioRef.current;
    if (!el || !audioFileUrl) return notify?.('먼저 MP3/WAV 음원 파일을 불러와 주세요.');
    ensureDeckDspWired();
    engineRef.current?.ensureContext?.();
    if (el.paused) {
      el.play().then(() => setDeckPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setDeckPlaying(false);
    }
  };

  // 악보 이미지 업로드
  const handleUploadSheetImage = (file) => {
    if (!file) return;
    if (sheetPreviewUrl) {
      try { URL.revokeObjectURL(sheetPreviewUrl); } catch (_) {}
    }
    setSheetPreviewUrl(URL.createObjectURL(file));
    const baseName = file.name.replace(/\.[^.]+$/, '');
    setSheetTitle(baseName);
    notify?.(`[${baseName}] 악보 이미지 로드 완료 — 아래 코드표를 확인하고 704샘플 밴드로 연주하세요!`);
  };

  // 코드표 파싱 실행
  const handleParseChordChart = () => {
    const res = parseChordTextChart(sheetChordText, sheetKey);
    if (res.bars.length === 0) {
      return notify?.('인식 가능한 코드(예: G, D/F#, Em7, C2)가 없습니다.');
    }
    setSheetKey(res.detectedKey);
    setParsedBars(res.bars);
    notify?.(`코드 ${res.bars.length}마디 추출 완료 (Key ${NOTE_NAMES[res.detectedKey]})`);
  };

  // 704샘플 WorshipAudioEngine 실제 풀밴드 악보 코드 연주 루프
  useEffect(() => {
    if (!sheetPlaying) {
      if (sheetTimerRef.current) clearInterval(sheetTimerRef.current);
      setSheetPlayBarIdx(-1);
      return undefined;
    }
    const engine = engineRef.current;
    if (!engine) return undefined;
    const g = engine.ensureContext();
    let nextTime = g.ctx.currentTime + 0.05;
    let stepCounter = 0;

    sheetTimerRef.current = setInterval(() => {
      const st = sheetPlayStateRef.current;
      if (!st.bars || st.bars.length === 0) return;
      const stepDur = 60 / Math.max(48, st.bpm) / 4;
      while (nextTime < g.ctx.currentTime + 0.11) {
        const bIdx = Math.floor(stepCounter / 16) % st.bars.length;
        const stepInBar = stepCounter % 16;
        const barObj = st.bars[bIdx];
        engine.scheduleStep({
          stepInBar,
          barIdx: bIdx,
          totalBars: st.bars.length,
          degree: barObj?.degree || 'I',
          keyOffset: st.key,
          bpm: st.bpm,
          drumGrid: st.drumGrid,
          tracksConfig: st.tracks,
          time: nextTime
        });
        const delayMs = Math.max(0, (nextTime - g.ctx.currentTime) * 1000);
        if (stepInBar === 0) {
          setTimeout(() => setSheetPlayBarIdx(bIdx), delayMs);
        }
        nextTime += stepDur;
        stepCounter += 1;
      }
    }, 25);

    return () => {
      if (sheetTimerRef.current) clearInterval(sheetTimerRef.current);
    };
  }, [sheetPlaying, engineRef]);

  return (
    <div className="max-w-[1560px] mx-auto space-y-3">
      <audio
        ref={deckAudioRef}
        src={audioFileUrl || undefined}
        onTimeUpdate={(e) => setDeckTime(e.currentTarget.currentTime || 0)}
        onLoadedMetadata={(e) => setDeckDuration(e.currentTarget.duration || 0)}
        onEnded={() => setDeckPlaying(false)}
      />

      {/* 서브 탭 스위처 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={`inline-flex p-0.5 rounded-xl border text-[11.5px] font-bold ${theme.subPanelBg}`}>
          <button
            type="button"
            onClick={() => setSubTab('media')}
            className={`h-8 px-3.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${subTab === 'media' ? theme.btnAccent : theme.textMuted}`}
          >
            <Video className="w-3.5 h-3.5" /> 유튜브 · 로컬 음원 DSP 데크
          </button>
          <button
            type="button"
            onClick={() => setSubTab('sheet')}
            className={`h-8 px-3.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${subTab === 'sheet' ? theme.btnAccent : theme.textMuted}`}
          >
            <FileText className="w-3.5 h-3.5" /> 악보 · 코드 AI 추출 → 704샘플 밴드 연주
          </button>
        </div>
        <span className={`text-[11px] font-mono ${theme.textMuted}`}>
          기존 LOCAL HD 704 샘플 오디오 엔진 · VJ 애널라이저 100% 직결
        </span>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: 유튜브 데크 + 로컬 MP3/WAV DSP 데크 */}
      {/* ================================================================= */}
      {subTab === 'media' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
          {/* 좌측 6컬럼: 유튜브 예배·찬양 플레이어 데크 */}
          <section className={`xl:col-span-6 p-4 rounded-2xl border space-y-3 ${theme.panelBg}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-rose-500" />
                <span className={`text-[12px] font-mono font-black tracking-wider ${theme.textPrimary}`}>
                  YOUTUBE WORSHIP DECK
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {ytId && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSendYoutubeToVj?.(ytUrl)}
                      className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${theme.btnNeutral}`}
                    >
                      VJ 배경 합성 →
                    </button>
                    <button
                      type="button"
                      onClick={() => onPushToBroadcast?.({ type: 'youtube', title: ytTitle || '유튜브 찬양', url: ytUrl })}
                      className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-black cursor-pointer whitespace-nowrap ${theme.btnAccent}`}
                    >
                      방송 큐 전송
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={ytUrl}
                onChange={(e) => setYtUrl(e.target.value)}
                placeholder="유튜브 링크 붙여넣기 (https://youtu.be/...)"
                className={`sm:col-span-8 h-9 px-3 rounded-xl border text-[12px] outline-none ${theme.inputBg}`}
              />
              <input
                type="text"
                value={ytTitle}
                onChange={(e) => setYtTitle(e.target.value)}
                placeholder="곡 제목 (선택)"
                className={`sm:col-span-4 h-9 px-3 rounded-xl border text-[12px] outline-none ${theme.inputBg}`}
              />
            </div>

            <div className="aspect-video w-full rounded-xl overflow-hidden border border-black/30 bg-[#090A0D] flex items-center justify-center">
              {ytId ? (
                <iframe
                  title="YouTube Worship Deck"
                  src={`https://www.youtube-nocookie.com/embed/${ytId}?start=${Math.max(0, Number(ytStartSec) || 0)}&loop=${ytLoopOn ? 1 : 0}&playlist=${ytId}&rel=0&modestbranding=1`}
                  className="w-full h-full border-0"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className={`text-center space-y-1.5 px-4 ${theme.textMuted}`}>
                  <Video className="w-8 h-8 mx-auto opacity-45" />
                  <div className="text-[12px] font-bold">유튜브 링크를 입력하면 바로 재생 및 VJ 배경·방송 큐로 연동됩니다</div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <label className="inline-flex items-center gap-1.5">
                <span className={`font-mono font-bold ${theme.textMuted}`}>시작 지점(초)</span>
                <input
                  type="number"
                  min={0}
                  value={ytStartSec}
                  onChange={(e) => setYtStartSec(Math.max(0, Number(e.target.value)))}
                  className={`w-16 h-7 px-2 rounded-lg border text-center font-mono outline-none ${theme.inputBg}`}
                />
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                <input type="checkbox" checked={ytLoopOn} onChange={(e) => setYtLoopOn(e.target.checked)} className="accent-amber-500" />
                <span>구간 반복(Loop)</span>
              </label>
            </div>
          </section>

          {/* 우측 6컬럼: 로컬 MP3/WAV 실시간 DSP 데크 */}
          <section className={`xl:col-span-6 p-4 rounded-2xl border space-y-3 ${theme.panelBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Music className={`w-4 h-4 ${theme.accentText}`} />
                <span className={`text-[12px] font-mono font-black tracking-wider ${theme.textPrimary}`}>
                  LOCAL AUDIO DSP DECK (MR · 이조 · 3-EQ · 덕킹)
                </span>
              </div>
              <label className={`h-7 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${theme.btnAccent}`}>
                <Upload className="w-3.5 h-3.5" />
                <span>MP3 / WAV 열기</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => { handleLoadLocalAudio(e.target.files?.[0]); e.target.value = ''; }}
                />
              </label>
            </div>

            {/* 파일 정보 + 자동 BPM/Key 뱃지 */}
            <div className={`px-3 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] ${theme.subPanelBg}`}>
              <span className={`font-bold truncate ${theme.textPrimary}`}>
                {audioFileName || '음원 파일을 열면 파형 · BPM · Key를 자동 분석합니다'}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {audioAnalyzing && (
                  <span className="inline-flex items-center gap-1 text-amber-400 font-mono text-[10px]">
                    <Loader2 className="w-3 h-3 animate-spin" /> 분석중...
                  </span>
                )}
                {audioMeta && (
                  <>
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${theme.oledBg}`}>
                      {audioMeta.bpm} BPM · Key {audioMeta.originalKeyLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBpm(audioMeta.bpm);
                        setKeyOffset(audioMeta.originalKeyIndex);
                        notify?.(`믹서 템포/키 동기화: ${audioMeta.bpm} BPM · Key ${audioMeta.originalKeyLabel}`);
                      }}
                      className={`h-6 px-2 rounded border text-[10px] font-bold cursor-pointer ${theme.btnNeutral}`}
                    >
                      믹서 반영
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* 클릭 시크 파형 캔버스 */}
            <div className="space-y-1">
              <canvas
                ref={waveCanvasRef}
                width={640}
                height={84}
                onClick={(e) => {
                  if (!deckAudioRef.current || !deckDuration) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  deckAudioRef.current.currentTime = ratio * deckDuration;
                  setDeckTime(ratio * deckDuration);
                }}
                className="w-full h-[84px] rounded-xl border border-black/30 cursor-pointer block"
              />
              <div className="flex items-center justify-between text-[10.5px] font-mono">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleDeckPlay}
                    className={`h-8 px-3.5 rounded-lg border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                      deckPlaying ? 'bg-rose-600 border-rose-500 text-white' : theme.btnAccent
                    }`}
                  >
                    {deckPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    <span>{deckPlaying ? '일시정지' : '재생'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (deckAudioRef.current) { deckAudioRef.current.currentTime = 0; setDeckTime(0); }
                    }}
                    className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> 처음
                  </button>
                </div>
                <span className={theme.textMuted}>
                  {formatSec(deckTime)} / {formatSec(deckDuration)}
                </span>
              </div>
            </div>

            {/* 실시간 DSP 컨트롤 (보컬제거 MR · 기도덕킹 · 속도 · 이조 · 3-EQ) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setDeckVocalMr((v) => !v)}
                className={`h-8 rounded-lg border text-[10.5px] font-black cursor-pointer ${deckVocalMr ? theme.btnAccent : theme.btnNeutral}`}
              >
                보컬제거 MR {deckVocalMr ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setDeckDucking((v) => !v)}
                className={`h-8 rounded-lg border text-[10.5px] font-black cursor-pointer ${deckDucking ? 'bg-rose-600 border-rose-500 text-white' : theme.btnNeutral}`}
              >
                기도 덕킹 {deckDucking ? '-12dB' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => { setDeckRate(1.0); setDeckTranspose(0); setDeckEq({ low: 0, mid: 0, high: 0 }); }}
                className={`h-8 rounded-lg border text-[10.5px] font-bold cursor-pointer ${theme.btnNeutral}`}
              >
                DSP 리셋
              </button>
              <label className={`h-8 px-2 rounded-lg border flex items-center gap-1.5 text-[10px] font-mono ${theme.subPanelBg}`}>
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(deckVol * 100)}
                  onChange={(e) => setDeckVol(Number(e.target.value) / 100)}
                  className="hms-slider flex-1 min-w-0"
                />
              </label>
            </div>

            <div className={`p-3 rounded-xl border grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-[10px] font-mono ${theme.subPanelBg}`}>
              <label className="space-y-1">
                <span className="flex justify-between"><span>속도</span><span>{deckRate.toFixed(2)}x</span></span>
                <input type="range" min={70} max={135} value={Math.round(deckRate * 100)} onChange={(e) => setDeckRate(Number(e.target.value) / 100)} className="hms-slider w-full" />
              </label>
              <label className="space-y-1">
                <span className="flex justify-between"><span>이조</span><span>{deckTranspose > 0 ? `+${deckTranspose}` : deckTranspose}반음</span></span>
                <input type="range" min={-6} max={6} value={deckTranspose} onChange={(e) => setDeckTranspose(Number(e.target.value))} className="hms-slider w-full" />
              </label>
              <label className="space-y-1">
                <span className="flex justify-between"><span>LOW</span><span>{deckEq.low}dB</span></span>
                <input type="range" min={-12} max={12} value={deckEq.low} onChange={(e) => setDeckEq((p) => ({ ...p, low: Number(e.target.value) }))} className="hms-slider w-full" />
              </label>
              <label className="space-y-1">
                <span className="flex justify-between"><span>MID</span><span>{deckEq.mid}dB</span></span>
                <input type="range" min={-12} max={12} value={deckEq.mid} onChange={(e) => setDeckEq((p) => ({ ...p, mid: Number(e.target.value) }))} className="hms-slider w-full" />
              </label>
              <label className="space-y-1">
                <span className="flex justify-between"><span>HIGH</span><span>{deckEq.high}dB</span></span>
                <input type="range" min={-12} max={12} value={deckEq.high} onChange={(e) => setDeckEq((p) => ({ ...p, high: Number(e.target.value) }))} className="hms-slider w-full" />
              </label>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: 악보 업로드 · 코드표 추출 → 기존 704샘플 풀밴드 연주 */}
      {/* ================================================================= */}
      {subTab === 'sheet' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
          {/* 좌측 5컬럼: 악보 이미지 / 코드 텍스트 입력 */}
          <section className={`xl:col-span-5 p-4 rounded-2xl border space-y-3 ${theme.panelBg}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[12px] font-mono font-black inline-flex items-center gap-1.5 ${theme.textPrimary}`}>
                <FileText className={`w-4 h-4 ${theme.accentText}`} /> 악보 · 코드 입력
              </span>
              <label className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${theme.btnAccent}`}>
                <Upload className="w-3.5 h-3.5" /> 악보 이미지 열기
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadSheetImage(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
            </div>

            {/* 추천 찬양 코드 프리셋 */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {WORSHIP_SHEET_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSheetTitle(tpl.title);
                    setSheetChordText(tpl.text);
                    setSheetBpm(tpl.bpm);
                    setSheetKey(tpl.keyOffset);
                    const res = parseChordTextChart(tpl.text, tpl.keyOffset);
                    setParsedBars(res.bars);
                    notify?.(`[${tpl.title}] 악보 코드 ${res.bars.length}마디 불러옴`);
                  }}
                  className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer ${theme.btnNeutral}`}
                >
                  {tpl.title.split('(')[0].trim()}
                </button>
              ))}
            </div>

            {sheetPreviewUrl && (
              <div className="max-h-[220px] overflow-y-auto rounded-xl border border-black/30 bg-white p-1">
                <img src={sheetPreviewUrl} alt="악보 미리보기" className="w-full h-auto block rounded" />
              </div>
            )}

            <div className="space-y-1.5">
              <input
                type="text"
                value={sheetTitle}
                onChange={(e) => setSheetTitle(e.target.value)}
                placeholder="찬양 곡 제목"
                className={`w-full h-8 px-2.5 rounded-lg border text-[12px] font-bold outline-none ${theme.inputBg}`}
              />
              <textarea
                rows={4}
                value={sheetChordText}
                onChange={(e) => setSheetChordText(e.target.value)}
                placeholder="| G | D/F# | Em7 | D | 형식으로 코드를 입력하거나 붙여넣으세요"
                className={`w-full p-2.5 rounded-xl border font-mono text-[12px] outline-none resize-none ${theme.inputBg}`}
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <select
                    value={sheetKey}
                    onChange={(e) => setSheetKey(Number(e.target.value))}
                    className={`h-8 px-2 rounded-lg border font-bold outline-none ${theme.inputBg}`}
                  >
                    {NOTE_NAMES.map((kn, idx) => <option key={kn} value={idx}>KEY {kn}</option>)}
                  </select>
                  <input
                    type="number"
                    min={48}
                    max={160}
                    value={sheetBpm}
                    onChange={(e) => setSheetBpm(Math.max(48, Math.min(160, Number(e.target.value))))}
                    className={`w-16 h-8 px-2 rounded-lg border text-center font-bold outline-none ${theme.inputBg}`}
                  />
                  <span className={theme.textMuted}>BPM</span>
                </div>
                <button
                  type="button"
                  onClick={handleParseChordChart}
                  className={`h-8 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${theme.btnAccent}`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> 코드 추출 · 분석
                </button>
              </div>
            </div>
          </section>

          {/* 우측 7컬럼: 추출된 마디 그리드 + 704샘플 실제 풀밴드 연주 */}
          <section className={`xl:col-span-7 p-4 rounded-2xl border space-y-3 ${theme.panelBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className={`text-[12px] font-mono font-black ${theme.textPrimary}`}>
                  704-SAMPLE BAND SHEET PLAYER ({parsedBars.length}마디 · KEY {NOTE_NAMES[sheetKey]} · {sheetBpm} BPM)
                </div>
                <div className={`text-[10.5px] ${theme.textMuted}`}>
                  MIX 콘솔에 켜져 있는 실제 악기(피아노·드럼·베이스·통기타·일렉·패드)로 악보 전체를 실시간 연주합니다.
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSheetPlaying((v) => !v)}
                  className={`h-8 px-3.5 rounded-lg border text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                    sheetPlaying ? 'bg-rose-600 border-rose-500 text-white' : 'bg-emerald-500 border-emerald-400 text-black'
                  }`}
                >
                  {sheetPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  <span>{sheetPlaying ? '악보 연주 정지' : '704샘플 밴드로 연주'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const first4 = parsedBars.slice(0, 4).map((b) => b.degree);
                    while (first4.length < 4) first4.push('I');
                    onApplyProgressionToMixer?.({ progression: first4, bpm: sheetBpm, keyOffset: sheetKey, title: sheetTitle });
                  }}
                  className={`h-8 px-3 rounded-lg border text-[11px] font-bold cursor-pointer ${theme.btnNeutral}`}
                >
                  MIX 콘솔 진행에 적용 →
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {parsedBars.map((bar, idx) => {
                const isNow = sheetPlaying && sheetPlayBarIdx === idx;
                return (
                  <div
                    key={idx}
                    style={isNow ? { borderColor: theme.accentHex } : undefined}
                    className={`p-2.5 rounded-xl border space-y-1.5 transition-all ${
                      isNow ? `${theme.subPanelBg} ring-2` : theme.subPanelBg
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className={theme.textFaint}>M{idx + 1}</span>
                      <span className={`font-black ${isNow ? theme.accentText : theme.textMuted}`}>{bar.raw}</span>
                    </div>
                    <div className={`text-[18px] font-mono font-black ${theme.textPrimary}`}>
                      {formatChordName(bar.degree, sheetKey)}
                    </div>
                    <select
                      value={bar.degree}
                      onChange={(e) => {
                        const next = [...parsedBars];
                        next[idx] = { ...next[idx], degree: e.target.value };
                        setParsedBars(next);
                      }}
                      className={`w-full h-6 px-1.5 rounded border text-[10px] font-mono font-bold outline-none ${theme.inputBg}`}
                    >
                      {Object.keys(CHORD_LIBRARY).map((deg) => (
                        <option key={deg} value={deg}>{deg} ({formatChordName(deg, sheetKey)})</option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
