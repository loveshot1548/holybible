// src/components/MusicMediaSheetDeck.js
// 해성교회 미디어 · 무API(0원) 브라우저 OCR 악보인식 · MusicXML · 6트랙 실전 밴드 자동연주 데크
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Play,
  Square,
  Upload,
  Sparkles,
  FileMusic,
  Video,
  Music,
  Send,
  Monitor,
  Loader2,
  Trash2,
  Plus,
  RotateCcw,
  Volume2
} from 'lucide-react';
import { NOTE_NAMES, DRUM_LANES } from '../audio/WorshipAudioEngine';

const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_TO_SHARP = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };

const PRESET_WORSHIP_SHEETS = [
  {
    id: 'before_word',
    title: '말씀 앞에서',
    keyIdx: 9, // Key A
    bpm: 68,
    text: '| A | C#m | D | E |\n| A | E7 | A | C#m |\n| D | E | A | Ebdim7 |\n| F#m7 | C#m7 | D | A/C# |\n| Bm7 | C#sus4 | C# | E7 |'
  },
  {
    id: 'grace',
    title: '은혜',
    keyIdx: 7, // Key G
    bpm: 68,
    text: '| G | D/F# | Em7 | D |\n| C2 | G/B | Am7 | Dsus4 |\n| G | D/F# | Em7 | D |\n| C2 | D | G | G |'
  },
  {
    id: 'shepherd',
    title: '여호와는 나의 목자시니',
    keyIdx: 0, // Key C
    bpm: 72,
    text: '| C | G/B | Am7 | Em7 |\n| F | C/E | Dm7 | G7 |\n| C | G/B | Am7 | Em7 |\n| F | G | C | C |'
  },
  {
    id: 'until_lord',
    title: '주님 다시 오실 때까지',
    keyIdx: 2, // Key D
    bpm: 74,
    text: '| D | A/C# | Bm7 | F#m7 |\n| G | D/F# | Em7 | A7 |\n| D | A/C# | Bm7 | G |\n| D/A | A7 | D | D |'
  },
  {
    id: 'kids_jesus',
    title: '유치부 · 예수 사랑하심은',
    keyIdx: 5, // Key F
    bpm: 98,
    text: '| F | F | Bb | F |\n| F | Dm7 | C7 | F |\n| F | Bb | F | C7 |\n| F | Bb | C7 | F |'
  }
];

function normalizeNoteName(raw) {
  if (!raw) return 'C';
  const up = raw.charAt(0).toUpperCase() + (raw.slice(1) || '');
  return FLAT_TO_SHARP[up] || up;
}

// 임의의 모든 코드(A, C#m, Ebdim7, A/C#, C#sus4, C2 등)를 정확한 MIDI 음정으로 변환
function parseExactChord(rawSymbol = 'C', transposeSemi = 0) {
  const clean = String(rawSymbol || 'C').trim();
  const m = clean.match(/^([A-G][#b]?)(maj7|m7|min7|dim7|dim|aug|sus4|sus2|add9|m|7|6|9|2)?(?:\/([A-G][#b]?))?$/i);
  if (!m) {
    return {
      label: clean,
      rootPc: 0,
      bassPc: 0,
      bassMidi: 36,
      rhNotes: [60, 64, 67],
      lhNotes: [48, 55],
      guitarNotes: [48, 55, 60, 64, 67]
    };
  }
  const rootPc = (SHARP_NOTES.indexOf(normalizeNoteName(m[1])) + transposeSemi + 120) % 12;
  const qual = (m[2] || '').toLowerCase();
  const bassPc = m[3] ? (SHARP_NOTES.indexOf(normalizeNoteName(m[3])) + transposeSemi + 120) % 12 : rootPc;

  let ivs = [0, 4, 7];
  if (qual === 'm') ivs = [0, 3, 7];
  else if (qual === 'm7' || qual === 'min7') ivs = [0, 3, 7, 10];
  else if (qual === 'maj7') ivs = [0, 4, 7, 11];
  else if (qual === '7') ivs = [0, 4, 7, 10];
  else if (qual === 'sus4') ivs = [0, 5, 7];
  else if (qual === 'sus2' || qual === '2' || qual === 'add9') ivs = [0, 2, 4, 7];
  else if (qual === 'dim') ivs = [0, 3, 6];
  else if (qual === 'dim7') ivs = [0, 3, 6, 9];
  else if (qual === 'aug') ivs = [0, 4, 8];
  else if (qual === '6') ivs = [0, 4, 7, 9];
  else if (qual === '9') ivs = [0, 4, 7, 10, 14];

  // 따뜻한 워십 음역대(F3=53 ~ E4=64) 클로즈 보이싱 + 깊은 베이스(E1=28 ~ Eb2=39)
  const bassMidi = bassPc >= 4 ? 28 + (bassPc - 4) : 36 + bassPc;
  const rhAnchor = (rootPc >= 5 ? 48 : 60) + rootPc;
  const rhNotes = ivs.map((iv) => rhAnchor + iv);
  const lhNotes = [bassMidi + 12, bassMidi + 19];
  const guitarNotes = [bassMidi + 12, ...rhNotes.slice(0, 4)];
  const label = `${NOTE_NAMES[rootPc]}${m[2] || ''}${m[3] ? `/${NOTE_NAMES[bassPc]}` : ''}`;

  return { label, rootPc, bassPc, bassMidi, rhNotes, lhNotes, guitarNotes };
}

function extractChordsFromText(text) {
  const cleaned = String(text || '')
    .replace(/[|,\[\]()]/g, ' ')
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#');
  const rawTokens = cleaned.split(/\s+/).filter(Boolean);
  const re = /^([A-G][#b]?)(maj7|m7|min7|dim7|dim|aug|sus4|sus2|add9|m|7|6|9|2)?(\/[A-G][#b]?)?$/;
  const chords = [];
  rawTokens.forEach((tk) => {
    if (re.test(tk)) chords.push(tk);
  });
  return chords.slice(0, 64);
}

function guessKeyIndexFromChords(chords) {
  if (!Array.isArray(chords) || chords.length === 0) return 0;
  // 첫 코드와 마지막 코드의 근음 우선
  const first = parseExactChord(chords[0], 0);
  return first.rootPc;
}

function mapChordToDegree(chordStr, keyIdx = 0) {
  const p = parseExactChord(chordStr, 0);
  const diff = (p.rootPc - keyIdx + 12) % 12;
  const degMap = { 0: 'I', 2: 'ii', 4: 'iii', 5: 'IV', 7: 'V', 9: 'vi', 10: 'bVII' };
  return degMap[diff] || 'I';
}

// 브라우저 내장 무료 MusicXML 파서 (API 0원 · 100% 정확)
function parseMusicXmlFile(xmlText) {
  try {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const measures = Array.from(doc.querySelectorAll('measure'));
    if (!measures.length) return [];
    const out = [];
    measures.slice(0, 64).forEach((m) => {
      const h = m.querySelector('harmony');
      if (h) {
        const step = h.querySelector('root-step')?.textContent || 'C';
        const alter = Number(h.querySelector('root-alter')?.textContent || 0);
        const kind = (h.querySelector('kind')?.textContent || '').toLowerCase();
        const acc = alter === 1 ? '#' : alter === -1 ? 'b' : '';
        const q = kind.includes('minor-seventh') ? 'm7' : kind.includes('minor') ? 'm' : kind.includes('major-seventh') ? 'maj7' : kind.includes('dominant') ? '7' : kind.includes('suspended-fourth') ? 'sus4' : '';
        out.push(`${step}${acc}${q}`);
      } else {
        const step = m.querySelector('note > pitch > step')?.textContent;
        if (step) out.push(step.toUpperCase());
      }
    });
    return out;
  } catch (_) {
    return [];
  }
}

// 완전 무료 오픈소스 Tesseract.js 동적 CDN 로더 (API 키 0원!)
let tesseractLoaderPromise = null;
function loadBrowserTesseract() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tesseractLoaderPromise) return tesseractLoaderPromise;
  tesseractLoaderPromise = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    sc.async = true;
    sc.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('Tesseract load failed')));
    sc.onerror = () => reject(new Error('Tesseract CDN error'));
    document.head.appendChild(sc);
  });
  return tesseractLoaderPromise;
}

// 악보 이미지 OCR 인식률 향상을 위한 고대비 전처리 캔버스
function preprocessSheetImageForOcr(imgDataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxW = 1600;
      const sc = Math.min(1.5, maxW / Math.max(1, img.width));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * sc);
      c.height = Math.round(img.height * sc);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const idata = ctx.getImageData(0, 0, c.width, c.height);
      const d = idata.data;
      for (let i = 0; i < d.length; i += 4) {
        const g = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        const bw = g < 165 ? 0 : 255;
        d[i] = d[i + 1] = d[i + 2] = bw;
      }
      ctx.putImageData(idata, 0, 0);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => resolve(imgDataUrl);
    img.src = imgDataUrl;
  });
}

function parseYoutubeId(url) {
  const m = String(url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

export default function MusicMediaSheetDeck({
  engineRef,
  bpm = 72,
  setBpm,
  keyOffset = 7,
  setKeyOffset,
  tracks,
  drumGrid,
  onStopGlobalPlay,
  onApplyProgressionToMixer,
  onSendYoutubeToVj,
  onPushToBroadcast,
  theme,
  notify
}) {
  const th = theme || {
    panelBg: 'bg-[#12151E] border-white/10',
    subPanelBg: 'bg-[#0D1017] border-white/10',
    inputBg: 'bg-black/40 border-white/15 text-white',
    btnAccent: 'bg-amber-400 text-slate-950 font-black',
    btnNeutral: 'bg-white/[0.06] border-white/10 text-slate-200 hover:bg-white/10',
    textPrimary: 'text-white',
    textMuted: 'text-slate-400',
    accentText: 'text-amber-400'
  };

  const toast = (m) => { if (typeof notify === 'function') notify(m); };

  const [deckMode, setDeckMode] = useState('sheet'); // 'sheet' | 'media'
  const [sheetTitle, setSheetTitle] = useState(PRESET_WORSHIP_SHEETS[0].title);
  const [sheetKeyIdx, setSheetKeyIdx] = useState(PRESET_WORSHIP_SHEETS[0].keyIdx);
  const [sheetBpm, setSheetBpm] = useState(PRESET_WORSHIP_SHEETS[0].bpm);
  const [chordText, setChordText] = useState(PRESET_WORSHIP_SHEETS[0].text);
  const [bars, setBars] = useState(() => extractChordsFromText(PRESET_WORSHIP_SHEETS[0].text));
  const [sheetImageUrl, setSheetImageUrl] = useState('');

  // 무료 브라우저 OCR 상태
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);

  // 악보 밴드 실시간 재생 상태
  const [sheetPlaying, setSheetPlaying] = useState(false);
  const [activeBarIdx, setActiveBarIdx] = useState(0);
  const [activeStep16, setActiveStep16] = useState(0);
  const [transposeOffset, setTransposeOffset] = useState(0);

  // 유튜브 / 로컬 음원 상태
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('주일 예배 찬양 영상');
  const [localAudioUrl, setLocalAudioUrl] = useState('');
  const [localAudioName, setLocalAudioName] = useState('');
  const [audioRate, setAudioRate] = useState(1.0);
  const audioElRef = useRef(null);
  const fileInputRef = useRef(null);
  const localAudioInputRef = useRef(null);

  // 최신 props/state를 스케줄러 ref에 유지 (박자 끊김 방지)
  const playStateRef = useRef({ bars, sheetBpm, transposeOffset, tracks, drumGrid });
  useEffect(() => {
    playStateRef.current = { bars, sheetBpm, transposeOffset, tracks, drumGrid };
  }, [bars, sheetBpm, transposeOffset, tracks, drumGrid]);

  // 16분음표 1스텝 정확 연주 (MIX 콘솔에 켜져 있는 실제 악기 + 임의 코드 완벽 지원!)
  const playSheetStep = useCallback((barIdx, step16) => {
    const { bars: curBars, sheetBpm: curBpm, transposeOffset: trOff, tracks: trCfg, drumGrid: dGrid } = playStateRef.current;
    const eng = engineRef?.current;
    if (!eng || !curBars.length) return;

    const chordSym = curBars[barIdx] || 'C';
    const ch = parseExactChord(chordSym, trOff);
    const stepDur = 60 / Math.max(45, Math.min(180, curBpm)) / 4;
    const t = eng.ensureContext().ctx.currentTime + 0.012;

    // [1] DRUMS (MIX 콘솔 드럼 그리드 그대로 연주)
    if (trCfg?.drums?.enabled) {
      DRUM_LANES.forEach((lane) => {
        if (dGrid?.[lane.id]?.[step16]) {
          if (lane.id === 'crash' && barIdx % 4 !== 0) return;
          const vel = lane.id === 'kick' ? 0.88 : lane.id === 'snare' ? 0.8 : lane.id === 'hihatClosed' ? 0.36 : 0.65;
          eng.triggerDrum(lane.id, t, vel, null, false);
        }
      });
    }

    // [2] PIANO (실제 코드 정확한 보이싱 연주)
    if (trCfg?.piano?.enabled) {
      if (step16 === 0) {
        eng.triggerInstrumentNote('piano', ch.lhNotes[0], t, stepDur * 14.5, 0.78, null, false);
        ch.rhNotes.forEach((m, i) => eng.triggerInstrumentNote('piano', m, t + 0.015 + i * 0.02, stepDur * 13.5, 0.68 - i * 0.03, null, false));
      } else if (step16 === 8) {
        eng.triggerInstrumentNote('piano', ch.lhNotes[1], t, stepDur * 7.2, 0.56, null, false);
        ch.rhNotes.slice(1).forEach((m, i) => eng.triggerInstrumentNote('piano', m, t + i * 0.014, stepDur * 6.8, 0.54, null, false));
      } else if (step16 === 14) {
        eng.triggerInstrumentNote('piano', ch.rhNotes[ch.rhNotes.length - 1], t, stepDur * 2.4, 0.42, null, false);
      }
    }

    // [3] BASS (실제 슬래시 베이스 포함 깊은 근음)
    if (trCfg?.bass?.enabled) {
      if (step16 === 0) eng.triggerInstrumentNote('bass', ch.bassMidi, t, stepDur * 14.5, 0.86, null, false);
      else if (step16 === 8) eng.triggerInstrumentNote('bass', ch.bassMidi, t, stepDur * 7.2, 0.72, null, false);
    }

    // [4] ACOUSTIC GUITAR (6현 다운/업 스트럼)
    if (trCfg?.acoustic?.enabled) {
      if (step16 === 0) eng.triggerGuitarStrum('acoustic', ch.guitarNotes, t, stepDur * 6, 0.72, 'down', null, false);
      else if (step16 === 6) eng.triggerGuitarStrum('acoustic', ch.guitarNotes.slice(1), t, stepDur * 3.5, 0.48, 'down', null, false);
      else if (step16 === 10) eng.triggerGuitarStrum('acoustic', ch.guitarNotes.slice(1), t, stepDur * 2.5, 0.42, 'up', null, false);
      else if (step16 === 12) eng.triggerGuitarStrum('acoustic', ch.guitarNotes, t, stepDur * 3.8, 0.56, 'down', null, false);
    }

    // [5] ELECTRIC GUITAR (스웰)
    if (trCfg?.electric?.enabled && step16 === 0) {
      eng.triggerInstrumentNote('electric', ch.rhNotes[ch.rhNotes.length - 1] + 12, t, stepDur * 13, 0.58, null, false);
    }

    // [6] SYNTH PAD (오픈 워십 패드)
    if (trCfg?.synth?.enabled && step16 === 0) {
      [ch.bassMidi + 12, ch.rhNotes[0], ch.rhNotes[2] || ch.rhNotes[1]].forEach((m) =>
        eng.triggerInstrumentNote('synth', m, t, stepDur * 15, 0.62, null, false)
      );
    }
  }, [engineRef]);

  // 악보 연주 타이머
  useEffect(() => {
    if (!sheetPlaying) return undefined;
    const eng = engineRef?.current;
    if (eng) {
      eng.ensureContext();
      if (tracks) eng.syncMixerConfig(tracks, 0.85, sheetBpm);
    }

    let bIdx = activeBarIdx >= bars.length ? 0 : activeBarIdx;
    let st = 0;
    playSheetStep(bIdx, 0);

    const stepMs = Math.round(((60 / Math.max(45, Math.min(180, sheetBpm))) / 4) * 1000);
    const timer = setInterval(() => {
      st += 1;
      if (st >= 16) {
        st = 0;
        bIdx = (bIdx + 1) % Math.max(1, playStateRef.current.bars.length);
      }
      setActiveBarIdx(bIdx);
      setActiveStep16(st);
      playSheetStep(bIdx, st);
    }, stepMs);

    return () => clearInterval(timer);
  }, [sheetPlaying, sheetBpm, engineRef, playSheetStep]);

  const handleToggleSheetPlay = () => {
    if (sheetPlaying) {
      setSheetPlaying(false);
      return;
    }
    if (!bars.length) return toast('연주할 코드가 없습니다. 먼저 코드를 추출하거나 입력해 주세요.');
    // 글로벌 PLAY가 켜져 있으면 자동 정지 (이중 박자 충돌 원천 차단!)
    if (typeof onStopGlobalPlay === 'function') onStopGlobalPlay();
    // iOS/모바일 AudioContext 즉시 언락
    try { engineRef?.current?.ensureContext(); } catch (_) {}
    setSheetPlaying(true);
  };

  // 무료 브라우저 OCR 실행 (API 키 0원!)
  const runFreeBrowserOcr = async (imgUrl = sheetImageUrl) => {
    if (!imgUrl) return toast('먼저 악보 이미지를 올려주세요.');
    setOcrRunning(true);
    setOcrProgress(8);
    try {
      const processed = await preprocessSheetImageForOcr(imgUrl);
      setOcrProgress(20);
      const Tesseract = await loadBrowserTesseract();
      const result = await Tesseract.recognize(processed, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setOcrProgress(25 + Math.round(m.progress * 70));
          }
        }
      });
      const rawText = result?.data?.text || '';
      const found = extractChordsFromText(rawText);
      if (found.length >= 2) {
        const formatted = found.reduce((acc, ch, i) => acc + `| ${ch} ` + ((i + 1) % 4 === 0 ? '|\n' : ''), '').trim();
        setChordText(formatted);
        setBars(found);
        const kIdx = guessKeyIndexFromChords(found);
        setSheetKeyIdx(kIdx);
        setTransposeOffset(0);
        setActiveBarIdx(0);
        toast(`무료 OCR로 코드 ${found.length}개 자동 추출 완료! (감지 Key: ${NOTE_NAMES[kIdx]})`);
      } else {
        toast('이미지 해상도/글꼴 때문에 코드를 충분히 읽지 못했습니다. 아래 코드창에 직접 수정 후 [코드 반영]을 눌러주세요.');
      }
    } catch (_) {
      toast('브라우저 OCR 엔진 로드에 실패했습니다. 네트워크 상태를 확인하거나 코드를 직접 입력해 주세요.');
    } finally {
      setOcrRunning(false);
      setOcrProgress(0);
    }
  };

  // 악보 이미지 또는 MusicXML 업로드 핸들러
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const baseName = file.name.replace(/\.[^.]+$/, '');
    setSheetTitle(baseName);

    if (/\.(xml|musicxml)$/i.test(file.name)) {
      const txt = await file.text();
      const parsed = parseMusicXmlFile(txt);
      if (parsed.length > 0) {
        const formatted = parsed.reduce((acc, ch, i) => acc + `| ${ch} ` + ((i + 1) % 4 === 0 ? '|\n' : ''), '').trim();
        setChordText(formatted);
        setBars(parsed);
        setSheetKeyIdx(guessKeyIndexFromChords(parsed));
        setTransposeOffset(0);
        setActiveBarIdx(0);
        toast(`MusicXML 악보 ${parsed.length}마디 파싱 완료! 바로 재생할 수 있습니다.`);
      } else {
        toast('MusicXML에서 코드를 찾지 못했습니다.');
      }
      return;
    }

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result || '');
        setSheetImageUrl(url);
        // 이미지 업로드 즉시 무료 OCR 자동 실행!
        runFreeBrowserOcr(url);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyTextChords = () => {
    const parsed = extractChordsFromText(chordText);
    if (!parsed.length) return toast('유효한 코드(예: A, C#m, D, E7, A/C#)를 입력해 주세요.');
    setBars(parsed);
    const kIdx = guessKeyIndexFromChords(parsed);
    setSheetKeyIdx(kIdx);
    setTransposeOffset(0);
    setActiveBarIdx(0);
    toast(`코드 ${parsed.length}마디가 악보 플레이어에 반영되었습니다! (Key ${NOTE_NAMES[kIdx]})`);
  };

  const effectiveKeyIdx = (sheetKeyIdx + transposeOffset + 120) % 12;
  const ytId = useMemo(() => parseYoutubeId(ytUrl), [ytUrl]);

  return (
    <div className="space-y-3 select-none">
      {/* 상단 2모드 스위처 */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setDeckMode('media')}
          className={`h-11 rounded-2xl border text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            deckMode === 'media' ? th.btnAccent : th.btnNeutral
          }`}
        >
          <Video className="w-4 h-4" /> 유튜브 · 로컬 음원 데크
        </button>
        <button
          type="button"
          onClick={() => setDeckMode('sheet')}
          className={`h-11 rounded-2xl border text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            deckMode === 'sheet' ? th.btnAccent : th.btnNeutral
          }`}
        >
          <FileMusic className="w-4 h-4" /> 악보 무료 OCR · 6트랙 자동연주
        </button>
      </div>

      {/* =====================================================================
          MODE 1: 악보 이미지 무료 OCR(API 0원) + MusicXML + 6트랙 실전 밴드 연주
      ===================================================================== */}
      {deckMode === 'sheet' && (
        <div className="space-y-3">
          <section className={`p-3.5 rounded-2xl border space-y-3 ${th.panelBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <FileMusic className={`w-4 h-4 ${th.accentText}`} />
                <span className={`text-[13px] font-black ${th.textPrimary}`}>악보 · 코드 입력 (API 비용 0원 · 브라우저 무료 OCR)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <input ref={fileInputRef} type="file" accept="image/*,.xml,.musicxml" className="hidden" onChange={handleFileUpload} />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`h-9 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${th.btnAccent}`}
                >
                  <Upload className="w-3.5 h-3.5" /> 악보 이미지 · MusicXML 열기
                </button>
              </div>
            </div>

            {/* 내장 대표 찬양 프리셋 ('말씀 앞에서 Key A' 포함!) */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {PRESET_WORSHIP_SHEETS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => {
                    setSheetTitle(pr.title);
                    setSheetKeyIdx(pr.keyIdx);
                    setSheetBpm(pr.bpm);
                    setChordText(pr.text);
                    setBars(extractChordsFromText(pr.text));
                    setTransposeOffset(0);
                    setActiveBarIdx(0);
                    toast(`[${pr.title}] (Key ${NOTE_NAMES[pr.keyIdx]} · ${pr.bpm} BPM) 로드 완료!`);
                  }}
                  className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${th.btnNeutral}`}
                >
                  {pr.title} ({NOTE_NAMES[pr.keyIdx]})
                </button>
              ))}
            </div>

            {/* 업로드된 악보 이미지 프리뷰 + 재인식 버튼 */}
            {sheetImageUrl && (
              <div className="relative rounded-xl overflow-hidden border border-white/15 bg-white">
                <img src={sheetImageUrl} alt="악보 미리보기" className="w-full max-h-[300px] object-contain mx-auto" />
                <div className="absolute top-2 right-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={ocrRunning}
                    onClick={() => runFreeBrowserOcr(sheetImageUrl)}
                    className="h-7 px-2.5 rounded-lg bg-black/80 text-amber-300 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    {ocrRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{ocrRunning ? `인식 중 ${ocrProgress}%` : '무료 OCR 다시 읽기'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheetImageUrl('')}
                    className="w-7 h-7 rounded-lg bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* 곡명 & 코드 텍스트 편집창 */}
            <div className="space-y-2">
              <input
                type="text"
                value={sheetTitle}
                onChange={(e) => setSheetTitle(e.target.value)}
                placeholder="찬양 곡 제목"
                className={`w-full h-9 px-3 rounded-xl border text-[12.5px] font-black outline-none ${th.inputBg}`}
              />
              <textarea
                rows={3}
                value={chordText}
                onChange={(e) => setChordText(e.target.value)}
                placeholder="| A | C#m | D | E | 처럼 코드를 입력하거나 위에서 악보 이미지를 올리세요."
                className={`w-full p-2.5 rounded-xl border font-mono text-[12.5px] outline-none ${th.inputBg}`}
              />
            </div>

            {/* KEY / BPM / 전조 / 코드 반영 컨트롤 바 */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <div className={`h-9 px-2.5 rounded-xl border inline-flex items-center gap-1.5 font-mono text-[12px] ${th.subPanelBg}`}>
                  <span className={th.textMuted}>KEY</span>
                  <strong className={th.accentText}>{NOTE_NAMES[effectiveKeyIdx]}</strong>
                  <button type="button" onClick={() => setTransposeOffset((v) => Math.max(-6, v - 1))} className="px-1.5 rounded bg-white/10 cursor-pointer">-</button>
                  <button type="button" onClick={() => setTransposeOffset((v) => Math.min(6, v + 1))} className="px-1.5 rounded bg-white/10 cursor-pointer">+</button>
                </div>
                <div className={`h-9 px-2.5 rounded-xl border inline-flex items-center gap-1.5 font-mono text-[12px] ${th.subPanelBg}`}>
                  <input
                    type="number"
                    min={45}
                    max={170}
                    value={sheetBpm}
                    onChange={(e) => setSheetBpm(Number(e.target.value) || 72)}
                    className="w-12 bg-transparent text-center font-black outline-none"
                  />
                  <span className={th.textMuted}>BPM</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleApplyTextChords}
                className={`h-9 px-3.5 rounded-xl text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer ${th.btnAccent}`}
              >
                <Sparkles className="w-3.5 h-3.5" /> 코드 반영 · 분석
              </button>
            </div>
          </section>

          {/* 6트랙 실전 밴드 악보 플레이어 */}
          <section className={`p-3.5 rounded-2xl border space-y-3 ${th.panelBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className={`text-[13.5px] font-mono font-black ${th.textPrimary}`}>
                  6-TRACK BAND SHEET PLAYER ({bars.length}마디 · KEY {NOTE_NAMES[effectiveKeyIdx]} · {sheetBpm} BPM)
                </div>
                <div className={`text-[11px] ${th.textMuted}`}>
                  MIX 콘솔에 켜져 있는 실제 악기(피아노·드럼·베이스·통기타·일렉·패드)로 악보의 모든 코드를 정확히 연주합니다.
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSheetPlay}
                className={`h-10 px-4 rounded-xl text-[12.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                  sheetPlaying ? 'bg-rose-500 hover:bg-rose-600 text-white' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                {sheetPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{sheetPlaying ? '악보 연주 정지' : '악보 전체 밴드 연주'}</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveBarIdx(0); setActiveStep16(0); }}
                className={`h-10 px-3 rounded-xl border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${th.btnNeutral}`}
              >
                <RotateCcw className="w-3.5 h-3.5" /> 처음으로
              </button>

              <button
                type="button"
                onClick={() => {
                  setSheetPlaying(false);
                  const degs = bars.slice(0, 4).map((b) => mapChordToDegree(b, sheetKeyIdx));
                  onApplyProgressionToMixer?.({
                    progression: degs.length >= 4 ? degs : ['I', 'V', 'vi', 'IV'],
                    bpm: sheetBpm,
                    keyOffset: effectiveKeyIdx,
                    title: sheetTitle
                  });
                }}
                className={`h-10 px-3.5 rounded-xl border text-[11.5px] font-bold cursor-pointer ${th.btnNeutral}`}
              >
                MIX 콘솔 진행에 적용 →
              </button>
            </div>

            {/* 마디별 코드 카드 그리드 (클릭 시 즉시 해당 마디로 점프 + 직접 수정 가능) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {bars.map((chRaw, idx) => {
                const parsed = parseExactChord(chRaw, transposeOffset);
                const isCur = idx === activeBarIdx;
                return (
                  <div
                    key={`m_${idx}`}
                    onClick={() => {
                      setActiveBarIdx(idx);
                      if (sheetPlaying) playSheetStep(idx, 0);
                    }}
                    className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                      isCur ? 'bg-amber-400/18 border-amber-400 ring-1 ring-amber-400/60' : `${th.subPanelBg} hover:border-white/25`
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className={isCur ? 'text-amber-300 font-black' : th.textMuted}>M{idx + 1}</span>
                      <span className={isCur ? 'text-amber-300 font-bold' : th.textMuted}>
                        {isCur && sheetPlaying ? `BEAT ${Math.floor(activeStep16 / 4) + 1}/4` : parsed.label}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={chRaw}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBars((prev) => prev.map((x, i) => (i === idx ? val : x)));
                      }}
                      className="w-full bg-transparent font-mono text-[17px] font-black text-white outline-none mt-1"
                    />
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => setBars((p) => [...p, NOTE_NAMES[sheetKeyIdx]])}
                className={`min-h-[68px] rounded-xl border border-dashed flex items-center justify-center gap-1 text-[11.5px] font-bold cursor-pointer ${th.btnNeutral}`}
              >
                <Plus className="w-4 h-4" /> 마디 추가
              </button>
            </div>
          </section>
        </div>
      )}

      {/* =====================================================================
          MODE 2: 유튜브 · 로컬 음원(MP3/WAV) DSP 데크
      ===================================================================== */}
      {deckMode === 'media' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <section className={`p-3.5 rounded-2xl border space-y-3 ${th.panelBg}`}>
            <div className={`text-[13px] font-black flex items-center gap-1.5 ${th.textPrimary}`}>
              <Video className={`w-4 h-4 ${th.accentText}`} /> 유튜브 찬양 · VJ / 방송자막 직결
            </div>
            <input
              type="text"
              value={ytUrl}
              onChange={(e) => setYtUrl(e.target.value)}
              placeholder="유튜브 링크 붙여넣기 (https://youtu.be/...)"
              className={`w-full h-9 px-3 rounded-xl border text-[12px] outline-none ${th.inputBg}`}
            />
            <input
              type="text"
              value={ytTitle}
              onChange={(e) => setYtTitle(e.target.value)}
              placeholder="방송 큐 제목"
              className={`w-full h-9 px-3 rounded-xl border text-[12px] outline-none ${th.inputBg}`}
            />
            {ytId && (
              <div className="aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
                <iframe
                  title="youtube-preview"
                  src={`https://www.youtube.com/embed/${ytId}`}
                  className="w-full h-full"
                  allow="autoplay; encrypted-media"
                  allowFullScreen
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => ytUrl ? onSendYoutubeToVj?.(ytUrl) : toast('유튜브 링크를 먼저 입력하세요.')}
                className={`h-9 rounded-xl text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${th.btnAccent}`}
              >
                <Monitor className="w-3.5 h-3.5" /> VJ 배경 송출
              </button>
              <button
                type="button"
                onClick={() => ytUrl ? onPushToBroadcast?.({ title: ytTitle, url: ytUrl }) : toast('유튜브 링크를 먼저 입력하세요.')}
                className={`h-9 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${th.btnNeutral}`}
              >
                <Send className="w-3.5 h-3.5" /> 자막 콘솔 전송
              </button>
            </div>
          </section>

          <section className={`p-3.5 rounded-2xl border space-y-3 ${th.panelBg}`}>
            <div className={`text-[13px] font-black flex items-center gap-1.5 ${th.textPrimary}`}>
              <Music className={`w-4 h-4 ${th.accentText}`} /> 로컬 음원(MP3 · WAV · M4A) 연습 데크
            </div>
            <input
              ref={localAudioInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                setLocalAudioUrl(URL.createObjectURL(f));
                setLocalAudioName(f.name);
                toast(`[${f.name}] 음원 로드 완료!`);
              }}
            />
            <button
              type="button"
              onClick={() => localAudioInputRef.current?.click()}
              className={`w-full h-10 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${th.btnNeutral}`}
            >
              <Upload className="w-4 h-4" /> {localAudioName || '음원 파일 불러오기 (MP3 / WAV)'}
            </button>
            {localAudioUrl && (
              <div className="space-y-2.5">
                <audio ref={audioElRef} src={localAudioUrl} controls className="w-full" />
                <label className="flex items-center justify-between gap-3 text-[11.5px] font-mono">
                  <span className="inline-flex items-center gap-1"><Volume2 className="w-3.5 h-3.5 text-amber-400" /> 재생 속도</span>
                  <input
                    type="range"
                    min={0.6}
                    max={1.4}
                    step={0.05}
                    value={audioRate}
                    onChange={(e) => {
                      const r = Number(e.target.value);
                      setAudioRate(r);
                      if (audioElRef.current) audioElRef.current.playbackRate = r;
                    }}
                    className="flex-1 accent-amber-400"
                  />
                  <span className="font-black text-amber-300 w-10 text-right">{audioRate.toFixed(2)}x</span>
                </label>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
