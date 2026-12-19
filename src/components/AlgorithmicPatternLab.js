// src/components/AlgorithmicPatternLab.js
// 알고리즘 패턴 사운드 랩 Pro v5.0 — 풀 커스텀 편집 · 그루브 튜닝 · 내 패턴 저장 에디션
// - 3대 제너레이티브 엔진 + 완전 자유 커스텀 편집:
//   1) Star Patterns (7×7 매트릭스): 셀 토글 · 행별 음정(C~B) 직접 튜닝 · 좌우/상하 반전 · 90° 회전 · 랜덤 변주
//   2) Number Patterns (수열 시퀀서): 셀 클릭 숫자 증감(0=쉼표) · 행 수(3~6행) 조절 · 직접 숫자열 입력(예: 1 3 5 3 2 4 6 5)
//   3) Tree Traversal (이진 트리): 노드별 음정/옥타브 튜닝 · 노드 건너뛰기(Mute) · 클릭으로 나만의 순회 경로 생성
// - 공통 그루브 튜닝 랙: 진행 방향(정방향/역방향/왕복/랜덤) · 옥타브(-1~+2) · 음 길이(Gate) · 스윙(Swing) · 벨로시티(Velocity)
// - 내 커스텀 패턴 영구 저장/불러오기/삭제 (localStorage) + 0-크래시 Ref 격리 스케줄러 + PRO 16-Step 드럼 시퀀서 전송
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeftRight,
  Dice5,
  Edit3,
  FlipHorizontal2,
  FlipVertical2,
  GitBranch,
  Grid,
  Hash,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Save,
  Send,
  Sliders,
  Sparkles,
  Trash2,
  VolumeX
} from 'lucide-react';
import { INSTRUMENT_META, NOTE_NAMES, getChordMidiNotes, midiToFreq } from '../audio/WorshipAudioEngine';

const CUSTOM_LAB_STORAGE_KEY = 'haesung_custom_pattern_lab_v1';
const WORSHIP_PENTATONIC = [0, 2, 4, 7, 9, 12, 14];
const EXTENDED_PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
const DRUM_ROW_MAP = ['crash', 'hihatClosed', 'hihatOpen', 'clap', 'snare', 'tomHigh', 'kick'];

const STAR_PATTERNS = [
  {
    id: 'right_triangle',
    label: 'Right Triangle',
    ko: '직각 삼각형 빌드업',
    desc: '점점 풍성해지는 워십 빌드업 아르페지오',
    fn: (i, j) => j <= i
  },
  {
    id: 'hollow_square',
    label: 'Hollow Square',
    ko: '할로우 스퀘어 프레임',
    desc: '첫 박·끝 박에 강세를 두는 공간감 있는 프레임 리듬',
    fn: (i, j) => i === 0 || i === 6 || j === 0 || j === 6
  },
  {
    id: 'diamond',
    label: 'Diamond',
    ko: '다이아몬드 크레센도',
    desc: '중앙으로 퍼졌다 다시 모이는 대칭형 하프 아르페지오',
    fn: (i, j) => Math.abs(i - 3) + Math.abs(j - 3) <= 3
  },
  {
    id: 'butterfly',
    label: 'Butterfly',
    ko: '버터플라이 폴리리듬',
    desc: '양 끝의 풍부한 화음과 중앙의 미니멀 휴지가 교차',
    fn: (i, j) => Math.abs(j - 3) >= Math.abs(i - 3)
  }
];

function buildStarMatrix(patternId) {
  const sp = STAR_PATTERNS.find((p) => p.id === patternId) || STAR_PATTERNS[0];
  const mat = [];
  for (let i = 0; i < 7; i++) {
    const row = [];
    for (let j = 0; j < 7; j++) row.push(Boolean(sp.fn(i, j)));
    mat.push(row);
  }
  return mat;
}

function buildNumberRows(id, rowCount = 6) {
  const safeRows = Math.max(3, Math.min(6, Number(rowCount) || 6));
  const rows = [];
  if (id === 'floyd') {
    let n = 1;
    for (let i = 0; i < safeRows; i++) {
      const r = [];
      for (let j = 0; j <= i; j++) r.push(n++);
      rows.push(r);
    }
  } else if (id === 'pascal') {
    for (let i = 0; i < safeRows; i++) {
      const r = [1];
      for (let j = 1; j <= i; j++) r.push((rows[i - 1][j - 1] || 0) + (rows[i - 1][j] || 0));
      rows.push(r);
    }
  } else if (id === 'pyramid') {
    for (let i = 0; i < safeRows; i++) {
      const r = [];
      for (let j = 0; j <= i; j++) r.push(j + 1);
      rows.push(r);
    }
  } else {
    for (let i = 0; i < safeRows; i++) {
      const r = [];
      for (let j = 0; j <= i; j++) r.push((i + j + 1) % 2);
      rows.push(r);
    }
  }
  return rows;
}

const NUMBER_PATTERNS = [
  { id: 'floyd', label: "Floyd's Triangle", ko: '플로이드 상승 스케일', desc: '연속 수열이 옥타브를 타고 부드럽게 상승' },
  { id: 'pascal', label: "Pascal's Triangle", ko: '파스칼 이항 하모니', desc: '이항계수(1-2-1, 1-3-3-1) 대칭 강약과 화음' },
  { id: 'pyramid', label: 'Number Pyramid', ko: '피라미드 아르페지오', desc: '1 → 1,2 → 1,2,3 점점 길어지는 반복 모티브' },
  { id: 'zero_one', label: '0-1 Triangle', ko: '0-1 바이너리 리듬', desc: '1은 메인 음정, 0은 쉼표/하이햇 고스트 노트' },
  { id: 'custom_seq', label: 'Custom Sequence', ko: '직접 숫자열 입력', desc: '원하는 숫자(0=쉼표, 1~12=음정)를 직접 입력해 연주' }
];

const DEFAULT_TREE_NODES = [
  { id: 'A', x: 160, y: 34, slot: 0 },
  { id: 'B', x: 88, y: 98, slot: 1 },
  { id: 'C', x: 232, y: 98, slot: 2 },
  { id: 'D', x: 48, y: 164, slot: 3 },
  { id: 'E', x: 126, y: 164, slot: 4 },
  { id: 'F', x: 194, y: 164, slot: 5 },
  { id: 'G', x: 272, y: 164, slot: 6 }
];

const TREE_EDGES = [
  ['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'F'], ['C', 'G']
];

const TREE_MODES = [
  { id: 'preorder', label: 'Preorder (전위)', order: ['A', 'B', 'D', 'E', 'C', 'F', 'G'], desc: '루트 → 왼쪽 → 오른쪽 순으로 전개' },
  { id: 'inorder', label: 'Inorder (중위)', order: ['D', 'B', 'E', 'A', 'F', 'C', 'G'], desc: '고음에서 루트를 거쳐 부드럽게 호흡' },
  { id: 'postorder', label: 'Postorder (후위)', order: ['D', 'E', 'B', 'F', 'G', 'C', 'A'], desc: '텐션을 쌓고 마지막 근음(A)으로 해결' },
  { id: 'levelorder', label: 'Level Order (BFS)', order: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], desc: '저음 루트에서 상단 옥타브로 정석 전개' },
  { id: 'custom', label: 'Custom Path (직접 경로)', order: ['A', 'C', 'G', 'E', 'B', 'D'], desc: '트리 노드를 순서대로 클릭해 나만의 순회 경로 생성' }
];

function loadSavedPatterns() {
  try {
    const raw = localStorage.getItem(CUSTOM_LAB_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function getDirectionIndex(rawStep, length, direction) {
  const len = Math.max(1, length);
  if (direction === 'reverse') return (len - 1) - (rawStep % len);
  if (direction === 'pingpong') {
    if (len <= 1) return 0;
    const cycle = (len - 1) * 2;
    const pos = rawStep % cycle;
    return pos < len ? pos : cycle - pos;
  }
  if (direction === 'random') return Math.floor(Math.random() * len);
  return rawStep % len;
}

export default function AlgorithmicPatternLab({
  engineRef,
  bpm = 74,
  keyOffset = 0,
  activeDegree = 'I',
  theme,
  onApplyDrumPattern,
  notify
}) {
  const [subTab, setSubTab] = useState('star'); // 'star' | 'number' | 'tree'
  const [harmonyMode, setHarmonyMode] = useState('chord'); // 'chord' | 'pentatonic' | 'drum'
  const [selectedInst, setSelectedInst] = useState('piano');
  const [speedMul, setSpeedMul] = useState(2); // 1=1/4, 2=1/8, 4=1/16

  // 공통 그루브 & 사운드 튜닝 파라미터
  const [direction, setDirection] = useState('forward'); // 'forward' | 'reverse' | 'pingpong' | 'random'
  const [octaveShift, setOctaveShift] = useState(0); // -1 ~ +2
  const [gatePct, setGatePct] = useState(85); // 15% (스타카토) ~ 180% (레가토)
  const [swingPct, setSwingPct] = useState(0); // 0% ~ 60%
  const [velocityPct, setVelocityPct] = useState(82); // 30% ~ 100%

  // Star 커스텀 상태 (7×7 매트릭스 + 행별 반음 오프셋)
  const [starId, setStarId] = useState('diamond');
  const [starMatrix, setStarMatrix] = useState(() => buildStarMatrix('diamond'));
  const [starRowOffsets, setStarRowOffsets] = useState([0, 0, 0, 0, 0, 0, 0]); // 각 행 -12~+12 반음 미세 튜닝

  // Number 커스텀 상태 (행 수 3~6 + 셀 편집 + 직접 숫자열 입력)
  const [numId, setNumId] = useState('pyramid');
  const [numRowCount, setNumRowCount] = useState(4);
  const [numEditMode, setNumEditMode] = useState(true); // true=클릭 시 숫자 편집, false=미리듣기만
  const [numCellOverrides, setNumCellOverrides] = useState({});
  const [customSeqText, setCustomSeqText] = useState('1 3 5 3 2 4 6 5 1 5 4 3 2 0 5 1');

  // Tree 커스텀 상태 (노드별 반음 튜닝 · 노드 뮤트 · 커스텀 순회 경로)
  const [treeId, setTreeId] = useState('preorder');
  const [treeClickAction, setTreeClickAction] = useState('preview'); // 'preview' | 'path' | 'mute' | 'tune'
  const [treeCustomPath, setTreeCustomPath] = useState(['A', 'B', 'E', 'C', 'G', 'F']);
  const [treeMutedNodes, setTreeMutedNodes] = useState({});
  const [treeNodeSemis, setTreeNodeSemis] = useState({ A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, G: 0 });
  const [selectedTreeNode, setSelectedTreeNode] = useState('A');

  // 저장된 커스텀 패턴 라이브러리
  const [savedPatterns, setSavedPatterns] = useState(() => loadSavedPatterns());
  const [saveNameInput, setSaveNameInput] = useState('');

  const [isPlaying, setIsPlaying] = useState(false);
  const [stepIdx, setStepIdx] = useState(-1);

  // 기준 7음 스케일 (Key + Harmony + Octave)
  const sevenNoteScale = useMemo(() => {
    const octAdd = octaveShift * 12;
    if (harmonyMode === 'chord') {
      const { notes } = getChordMidiNotes(activeDegree, keyOffset, 4);
      const r = notes[0] + octAdd;
      const n2 = notes[1] + octAdd;
      const n3 = notes[2] + octAdd;
      const n4 = (notes[3] ?? notes[0] + 12) + octAdd;
      return [r - 12, r, n2, n3, n4, r + 12, n3 + 12];
    }
    const base = 60 + keyOffset + octAdd;
    return WORSHIP_PENTATONIC.map((iv) => base + iv);
  }, [harmonyMode, activeDegree, keyOffset, octaveShift]);

  // Number 모드용 확장 스케일 (1~12 숫자 대응)
  const numberScale = useMemo(() => {
    const octAdd = octaveShift * 12;
    if (harmonyMode === 'chord') {
      const { notes } = getChordMidiNotes(activeDegree, keyOffset, 4);
      const base4 = notes.map((n) => n + octAdd);
      return [...base4, ...base4.map((n) => n + 12), ...base4.map((n) => n + 24)];
    }
    const base = 60 + keyOffset + octAdd;
    return EXTENDED_PENTATONIC.map((iv) => base + iv);
  }, [harmonyMode, activeDegree, keyOffset, octaveShift]);

  // Number 행 배열 (셀 오버라이드 및 직접 숫자열 반영)
  const numRows = useMemo(() => {
    if (numId === 'custom_seq') {
      const nums = String(customSeqText || '')
        .split(/[\s,]+/)
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n >= 0 && n <= 24);
      const safe = nums.length > 0 ? nums.slice(0, 32) : [1, 3, 5, 3];
      // 8개씩 행 분할 표시
      const chunked = [];
      for (let i = 0; i < safe.length; i += 8) chunked.push(safe.slice(i, i + 8));
      return chunked;
    }
    const base = buildNumberRows(numId, numRowCount);
    return base.map((row, ri) =>
      row.map((val, ci) => {
        const k = `${numId}_${ri}_${ci}`;
        return k in numCellOverrides ? numCellOverrides[k] : val;
      })
    );
  }, [numId, numRowCount, numCellOverrides, customSeqText]);

  const flatNumCells = useMemo(() => {
    const arr = [];
    numRows.forEach((r, ri) => r.forEach((val, ci) => arr.push({ ri, ci, val })));
    return arr;
  }, [numRows]);

  const activeTreeOrder = useMemo(() => {
    if (treeId === 'custom') return treeCustomPath.length > 0 ? treeCustomPath : ['A'];
    const found = TREE_MODES.find((t) => t.id === treeId) || TREE_MODES[0];
    return found.order;
  }, [treeId, treeCustomPath]);

  // Ref 스냅샷 — 타이머가 React 리렌더와 완전히 무관하게 최신 튜닝 값을 0-크래시로 읽음
  const runtimeRef = useRef({});
  useEffect(() => {
    runtimeRef.current = {
      subTab,
      harmonyMode,
      selectedInst,
      direction,
      gatePct,
      swingPct,
      velocityPct,
      sevenNoteScale,
      numberScale,
      starMatrix,
      starRowOffsets,
      flatNumCells,
      numId,
      activeTreeOrder,
      treeMutedNodes,
      treeNodeSemis,
      bpm,
      speedMul
    };
  }, [
    subTab, harmonyMode, selectedInst, direction, gatePct, swingPct, velocityPct,
    sevenNoteScale, numberScale, starMatrix, starRowOffsets, flatNumCells, numId,
    activeTreeOrder, treeMutedNodes, treeNodeSemis, bpm, speedMul
  ]);

  const fireNoteDirect = (midi, velScale, instId, offsetSec = 0) => {
    const engine = engineRef?.current;
    if (!engine) return;
    const st = runtimeRef.current;
    const g = engine.ensureContext();
    const t = g.ctx.currentTime + Math.max(0, offsetSec);
    const stepSec = (60 / Math.max(45, st.bpm || 74)) / Math.max(1, st.speedMul || 2);
    const dur = Math.max(0.08, Math.min(2.6, stepSec * ((st.gatePct || 85) / 100)));
    const vel = Math.max(0.12, Math.min(1.0, velScale * ((st.velocityPct || 82) / 100)));

    if (instId === 'drums') {
      const lane = DRUM_ROW_MAP[Math.abs(midi) % DRUM_ROW_MAP.length];
      engine.triggerDrum(lane, t, vel, null, true);
    } else {
      const playMidi = instId === 'bass' && midi >= 48 ? midi - 12 : midi;
      engine.triggerInstrumentNote(instId, playMidi, t, dur, vel, null, true);
    }
  };

  // 스윙(Swing) 지원 재귀 setTimeout 스케줄러 (프리징·이중 타이머 0%)
  useEffect(() => {
    if (!isPlaying) {
      setStepIdx(-1);
      return undefined;
    }
    const engine = engineRef?.current;
    if (!engine) return undefined;
    engine.ensureContext();

    let alive = true;
    let timerId = null;
    let stepCounter = 0;

    const scheduleNext = () => {
      if (!alive) return;
      const st = runtimeRef.current;
      const s = stepCounter++;
      const scale = st.sevenNoteScale || [60, 62, 64, 67, 69, 72, 74];
      const nScale = st.numberScale || scale;

      if (st.subTab === 'star') {
        const col = getDirectionIndex(s, 7, st.direction);
        setStepIdx(col);
        const litRows = [];
        for (let r = 0; r < 7; r++) {
          if (st.starMatrix[r]?.[col]) litRows.push(r);
        }

        if (st.harmonyMode === 'drum' || st.selectedInst === 'drums') {
          litRows.slice(0, 3).forEach((r) => {
            engine.triggerDrum(DRUM_ROW_MAP[r % DRUM_ROW_MAP.length], null, (r === 6 ? 0.92 : 0.68) * ((st.velocityPct || 82) / 100), null, true);
          });
        } else if (litRows.length > 0) {
          const picks =
            litRows.length <= 3
              ? litRows
              : [litRows[litRows.length - 1], litRows[Math.floor(litRows.length / 2)], litRows[0]];
          picks.reverse().forEach((r, idx) => {
            const baseMidi = scale[(6 - r) % scale.length];
            const midi = baseMidi + (st.starRowOffsets?.[r] || 0);
            fireNoteDirect(midi, idx === 0 ? 0.92 : 0.72, st.selectedInst, idx * 0.022);
          });
        }
      } else if (st.subTab === 'number') {
        const len = Math.max(1, st.flatNumCells.length);
        const idx = getDirectionIndex(s, len, st.direction);
        setStepIdx(idx);
        const cell = st.flatNumCells[idx];
        if (cell) {
          if (cell.val === 0) {
            if (st.numId === 'zero_one') {
              engine.triggerDrum('hihatClosed', null, 0.36 * ((st.velocityPct || 82) / 100), null, true);
            }
            // 커스텀/기타 수열에서 0은 깔끔한 쉼표(Rest)로 동작!
          } else if (st.harmonyMode === 'drum' || st.selectedInst === 'drums') {
            const lane = DRUM_ROW_MAP[Math.abs(cell.val) % DRUM_ROW_MAP.length];
            engine.triggerDrum(lane, null, 0.85 * ((st.velocityPct || 82) / 100), null, true);
          } else {
            const midi = nScale[Math.abs(cell.val - 1) % nScale.length];
            fireNoteDirect(midi, cell.ci === 0 ? 0.96 : 0.78, st.selectedInst, 0);
          }
        }
      } else if (st.subTab === 'tree') {
        const order = st.activeTreeOrder?.length ? st.activeTreeOrder : ['A'];
        const idx = getDirectionIndex(s, order.length, st.direction);
        setStepIdx(idx);
        const nid = order[idx];
        if (nid && !st.treeMutedNodes?.[nid]) {
          const nodeObj = DEFAULT_TREE_NODES.find((n) => n.id === nid);
          if (nodeObj) {
            const midi = scale[nodeObj.slot % scale.length] + (st.treeNodeSemis?.[nid] || 0);
            fireNoteDirect(midi, idx === 0 ? 0.96 : 0.78, st.selectedInst, 0);
          }
        }
      }

      // Swing 동적 인터벌 (짝수/홀수 스텝 미세 밀고 당김)
      const baseMs = Math.max(105, Math.round((60000 / Math.max(45, st.bpm || 74)) / Math.max(1, st.speedMul || 2)));
      const swingAmt = ((st.swingPct || 0) / 100) * 0.42;
      const nextMs = Math.max(70, Math.round(s % 2 === 0 ? baseMs * (1 + swingAmt) : baseMs * (1 - swingAmt)));
      timerId = setTimeout(scheduleNext, nextMs);
    };

    scheduleNext();
    return () => {
      alive = false;
      if (timerId) clearTimeout(timerId);
    };
  }, [isPlaying, engineRef]);

  // Star 매트릭스 원클릭 변형 도구들
  const transformStarMatrix = (op) => {
    setStarMatrix((prev) => {
      if (op === 'clear') return Array.from({ length: 7 }, () => Array(7).fill(false));
      if (op === 'flipH') return prev.map((row) => [...row].reverse());
      if (op === 'flipV') return [...prev].reverse().map((row) => [...row]);
      if (op === 'rotate') {
        return Array.from({ length: 7 }, (_, r) => Array.from({ length: 7 }, (_, c) => prev[6 - c][r]));
      }
      if (op === 'random') {
        return Array.from({ length: 7 }, () => Array.from({ length: 7 }, () => Math.random() < 0.32));
      }
      return buildStarMatrix(starId);
    });
  };

  // 현재 커스텀 튜닝 전체를 "내 패턴"으로 영구 저장
  const handleSaveCustomLabPattern = () => {
    const clean = saveNameInput.trim();
    if (!clean) return notify?.('저장할 패턴 이름을 입력해 주세요.');
    const snap = {
      id: `pat_${Date.now()}`,
      name: clean,
      subTab,
      harmonyMode,
      selectedInst,
      speedMul,
      direction,
      octaveShift,
      gatePct,
      swingPct,
      velocityPct,
      starId,
      starMatrix,
      starRowOffsets,
      numId,
      numRowCount,
      numCellOverrides,
      customSeqText,
      treeId,
      treeCustomPath,
      treeMutedNodes,
      treeNodeSemis
    };
    const next = [snap, ...savedPatterns].slice(0, 18);
    setSavedPatterns(next);
    try { localStorage.setItem(CUSTOM_LAB_STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
    setSaveNameInput('');
    notify?.(`[${clean}] 내 커스텀 패턴 저장 완료!`);
  };

  const handleLoadSavedPattern = (snap) => {
    if (!snap) return;
    setSubTab(snap.subTab || 'star');
    setHarmonyMode(snap.harmonyMode || 'chord');
    setSelectedInst(snap.selectedInst || 'piano');
    setSpeedMul(snap.speedMul || 2);
    setDirection(snap.direction || 'forward');
    setOctaveShift(snap.octaveShift ?? 0);
    setGatePct(snap.gatePct ?? 85);
    setSwingPct(snap.swingPct ?? 0);
    setVelocityPct(snap.velocityPct ?? 82);
    if (snap.starId) setStarId(snap.starId);
    if (Array.isArray(snap.starMatrix)) setStarMatrix(snap.starMatrix);
    if (Array.isArray(snap.starRowOffsets)) setStarRowOffsets(snap.starRowOffsets);
    if (snap.numId) setNumId(snap.numId);
    if (snap.numRowCount) setNumRowCount(snap.numRowCount);
    if (snap.numCellOverrides) setNumCellOverrides(snap.numCellOverrides);
    if (typeof snap.customSeqText === 'string') setCustomSeqText(snap.customSeqText);
    if (snap.treeId) setTreeId(snap.treeId);
    if (Array.isArray(snap.treeCustomPath)) setTreeCustomPath(snap.treeCustomPath);
    if (snap.treeMutedNodes) setTreeMutedNodes(snap.treeMutedNodes);
    if (snap.treeNodeSemis) setTreeNodeSemis(snap.treeNodeSemis);
    setStepIdx(-1);
    notify?.(`[${snap.name}] 커스텀 패턴 불러오기 완료`);
  };

  const handleDeleteSavedPattern = (id) => {
    const next = savedPatterns.filter((x) => x.id !== id);
    setSavedPatterns(next);
    try { localStorage.setItem(CUSTOM_LAB_STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
  };

  const handleSendToDrumSequencer = () => {
    const newGrid = {
      kick: Array(16).fill(false),
      snare: Array(16).fill(false),
      hihatClosed: Array(16).fill(false),
      hihatOpen: Array(16).fill(false),
      clap: Array(16).fill(false),
      tomHigh: Array(16).fill(false),
      tomLow: Array(16).fill(false),
      crash: Array(16).fill(false)
    };
    if (subTab === 'star') {
      for (let step = 0; step < 16; step++) {
        const col = getDirectionIndex(step, 7, direction);
        newGrid.kick[step] = Boolean(starMatrix[6]?.[col]) || step === 0;
        newGrid.snare[step] = step === 4 || step === 12 || (Boolean(starMatrix[4]?.[col]) && step % 4 === 2);
        newGrid.hihatClosed[step] = Boolean(starMatrix[1]?.[col]) || step % 2 === 0;
        newGrid.tomHigh[step] = Boolean(starMatrix[2]?.[col]) && step % 4 === 3;
      }
    } else if (subTab === 'number') {
      for (let step = 0; step < 16; step++) {
        const cell = flatNumCells[getDirectionIndex(step, flatNumCells.length, direction)];
        if (!cell) continue;
        newGrid.kick[step] = cell.val > 0 && cell.val % 2 === 1 && step % 2 === 0;
        newGrid.hihatClosed[step] = cell.val > 0;
        newGrid.snare[step] = step === 4 || step === 12;
      }
    } else {
      activeTreeOrder.forEach((nid, i) => {
        if (treeMutedNodes[nid]) return;
        const step = (i * 2) % 16;
        if (nid === 'A') newGrid.kick[step] = true;
        else if (nid === 'B' || nid === 'C') newGrid.snare[step] = true;
        else newGrid.hihatClosed[step] = true;
      });
    }
    onApplyDrumPattern?.(newGrid);
    notify?.('튜닝된 패턴을 PRO 16-Step 드럼 시퀀서로 전송했습니다.');
  };

  return (
    <div className="max-w-[1560px] mx-auto space-y-3">
      {/* 1. 상단 메인 툴바 (모드 · 스케일 · 악기 · 배속 · 재생 · 드럼 전송) */}
      <section className={`p-3 rounded-2xl border space-y-2.5 ${theme.panelBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <div className={`inline-flex p-0.5 rounded-lg border text-[11px] font-bold shrink-0 ${theme.subPanelBg}`}>
              {[
                { id: 'star', icon: Grid, label: 'Star Patterns' },
                { id: 'number', icon: Hash, label: 'Number Patterns' },
                { id: 'tree', icon: GitBranch, label: 'Tree Traversal' }
              ].map((tb) => {
                const Ic = tb.icon;
                return (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => { setSubTab(tb.id); setStepIdx(-1); }}
                    className={`h-7 px-2.5 rounded-md inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      subTab === tb.id ? theme.btnActiveTab : theme.btnInactiveTab
                    }`}
                  >
                    <Ic className="w-3.5 h-3.5 shrink-0" />
                    <span>{tb.label}</span>
                  </button>
                );
              })}
            </div>

            <select
              value={harmonyMode}
              onChange={(e) => setHarmonyMode(e.target.value)}
              className={`h-8 px-2 rounded-lg border text-[11px] font-bold outline-none ${theme.inputBg}`}
            >
              <option value="chord">화음 퀀타이즈 (불협 0%)</option>
              <option value="pentatonic">펜타토닉 멜로디</option>
              <option value="drum">드럼 그루브 매핑</option>
            </select>

            {harmonyMode !== 'drum' && (
              <select
                value={selectedInst}
                onChange={(e) => setSelectedInst(e.target.value)}
                className={`h-8 px-2 rounded-lg border text-[11px] font-bold outline-none ${theme.inputBg}`}
              >
                {INSTRUMENT_META.filter((m) => m.id !== 'drums').map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            )}

            <div className={`inline-flex p-0.5 rounded-lg border text-[10.5px] font-mono font-bold shrink-0 ${theme.subPanelBg}`}>
              {[{ v: 1, l: '1/4' }, { v: 2, l: '1/8' }, { v: 4, l: '1/16' }].map((sp) => (
                <button
                  key={sp.v}
                  type="button"
                  onClick={() => setSpeedMul(sp.v)}
                  className={`h-7 px-2 rounded cursor-pointer whitespace-nowrap ${speedMul === sp.v ? theme.btnAccent : theme.textMuted}`}
                >
                  {sp.l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className={`h-8 px-3.5 rounded-lg border text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isPlaying ? 'bg-[#EF4444] border-[#DC2626] text-white' : theme.btnAccent
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? '패턴 정지' : '패턴 재생'}</span>
            </button>

            <button
              type="button"
              onClick={handleSendToDrumSequencer}
              className={`h-8 px-3 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${theme.btnNeutral}`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>드럼 시퀀서 전송</span>
            </button>
          </div>
        </div>

        {/* 2. 공통 실시간 그루브 & 튜닝 랙 (방향 · 옥타브 · Gate · Swing · Velocity) */}
        <div className={`p-2.5 rounded-xl border grid grid-cols-1 lg:grid-cols-12 gap-3 items-center ${theme.subPanelBg}`}>
          {/* 진행 방향 4종 */}
          <div className="lg:col-span-4 flex items-center gap-1.5 flex-wrap">
            <span className={`text-[10px] font-mono font-black inline-flex items-center gap-1 mr-1 ${theme.accentText}`}>
              <ArrowLeftRight className="w-3 h-3" /> FLOW
            </span>
            {[
              { id: 'forward', label: '정방향 →' },
              { id: 'reverse', label: '← 역방향' },
              { id: 'pingpong', label: '↔ 왕복' },
              { id: 'random', label: '랜덤' }
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDirection(d.id)}
                className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                  direction === d.id ? theme.btnAccent : theme.btnNeutral
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* 4대 실시간 튜닝 슬라이더 */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[10px] font-mono">
            <label className="space-y-1">
              <span className="flex justify-between">
                <span className={theme.textMuted}>옥타브</span>
                <span className={`font-bold ${theme.accentText}`}>{octaveShift > 0 ? `+${octaveShift}` : octaveShift} OCT</span>
              </span>
              <input type="range" min={-1} max={2} step={1} value={octaveShift} onChange={(e) => setOctaveShift(Number(e.target.value))} className="hms-slider w-full" />
            </label>

            <label className="space-y-1">
              <span className="flex justify-between">
                <span className={theme.textMuted}>음 길이(Gate)</span>
                <span className="font-bold">{gatePct}%</span>
              </span>
              <input type="range" min={15} max={180} step={5} value={gatePct} onChange={(e) => setGatePct(Number(e.target.value))} className="hms-slider w-full" />
            </label>

            <label className="space-y-1">
              <span className="flex justify-between">
                <span className={theme.textMuted}>스윙(Swing)</span>
                <span className="font-bold">{swingPct}%</span>
              </span>
              <input type="range" min={0} max={60} step={2} value={swingPct} onChange={(e) => setSwingPct(Number(e.target.value))} className="hms-slider w-full" />
            </label>

            <label className="space-y-1">
              <span className="flex justify-between">
                <span className={theme.textMuted}>강약(Vel)</span>
                <span className="font-bold">{velocityPct}%</span>
              </span>
              <input type="range" min={30} max={100} step={2} value={velocityPct} onChange={(e) => setVelocityPct(Number(e.target.value))} className="hms-slider w-full" />
            </label>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* TAB 1: STAR PATTERNS (7×7 커스텀 매트릭스 + 행별 음정 튜닝 + 변형 도구) */}
      {/* ===================================================================== */}
      {subTab === 'star' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          <div className="lg:col-span-4 space-y-2">
            {STAR_PATTERNS.map((sp) => {
              const active = starId === sp.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setStarId(sp.id);
                    setStarMatrix(buildStarMatrix(sp.id));
                  }}
                  style={active ? { borderColor: theme.accentHex } : undefined}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${theme.panelBg}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[12px] font-mono font-black truncate ${active ? theme.accentText : theme.textPrimary}`}>{sp.label}</span>
                    <span className={`text-[10px] font-bold shrink-0 ${theme.textMuted}`}>{sp.ko}</span>
                  </div>
                  <p className={`text-[10.5px] leading-snug ${theme.textMuted}`}>{sp.desc}</p>
                </button>
              );
            })}
          </div>

          <div className={`lg:col-span-8 p-4 rounded-2xl border space-y-3 ${theme.panelBg}`}>
            {/* 매트릭스 원클릭 변형 바 */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[10.5px] font-mono font-black ${theme.textPrimary}`}>
                7×7 CUSTOM MATRIX · 왼쪽 음정 클릭으로 행별 반음 튜닝
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                <button type="button" onClick={() => transformStarMatrix('flipH')} className={`h-6 px-2 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`} title="좌우 반전"><FlipHorizontal2 className="w-3 h-3" /> 좌우</button>
                <button type="button" onClick={() => transformStarMatrix('flipV')} className={`h-6 px-2 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`} title="상하 반전"><FlipVertical2 className="w-3 h-3" /> 상하</button>
                <button type="button" onClick={() => transformStarMatrix('rotate')} className={`h-6 px-2 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`} title="90° 회전"><RotateCw className="w-3 h-3" /> 90°</button>
                <button type="button" onClick={() => transformStarMatrix('random')} className={`h-6 px-2 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`} title="랜덤 패턴 생성"><Dice5 className="w-3 h-3" /> 랜덤</button>
                <button type="button" onClick={() => transformStarMatrix('clear')} className={`h-6 px-2 rounded border text-[10px] font-bold cursor-pointer ${theme.btnNeutral}`}>비우기</button>
                <button type="button" onClick={() => { transformStarMatrix('reset'); setStarRowOffsets([0, 0, 0, 0, 0, 0, 0]); }} className={`h-6 px-2 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`}><RotateCcw className="w-3 h-3" /> 복원</button>
              </div>
            </div>

            <div className={`p-3 rounded-xl border space-y-1.5 ${theme.oledBg}`}>
              {starMatrix.map((row, rIdx) => {
                const midi = sevenNoteScale[6 - rIdx] + (starRowOffsets[rIdx] || 0);
                const rowTag = harmonyMode === 'drum' ? DRUM_ROW_MAP[rIdx].slice(0, 3).toUpperCase() : NOTE_NAMES[((midi % 12) + 12) % 12];
                return (
                  <div key={rIdx} className="grid items-center gap-1.5" style={{ gridTemplateColumns: '64px repeat(7, minmax(0, 1fr))' }}>
                    {/* 행별 음정 직접 +/- 튜닝 컨트롤 */}
                    <div className="flex items-center justify-between bg-white/5 rounded-md px-1 h-7">
                      {harmonyMode !== 'drum' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setStarRowOffsets((p) => p.map((v, i) => (i === rIdx ? Math.max(-12, v - 1) : v)))}
                            className="text-zinc-400 hover:text-white text-[10px] font-mono px-0.5 cursor-pointer"
                          >
                            -
                          </button>
                          <button
                            type="button"
                            onClick={() => fireNoteDirect(midi, 0.85, selectedInst, 0)}
                            className="text-[10px] font-mono font-black text-amber-300 cursor-pointer"
                            title="클릭해 이 행의 음정 미리듣기"
                          >
                            {rowTag}
                          </button>
                          <button
                            type="button"
                            onClick={() => setStarRowOffsets((p) => p.map((v, i) => (i === rIdx ? Math.min(12, v + 1) : v)))}
                            className="text-zinc-400 hover:text-white text-[10px] font-mono px-0.5 cursor-pointer"
                          >
                            +
                          </button>
                        </>
                      ) : (
                        <span className="text-[9.5px] font-mono font-bold text-zinc-400 mx-auto">{rowTag}</span>
                      )}
                    </div>

                    {row.map((on, cIdx) => {
                      const isHead = isPlaying && stepIdx === cIdx;
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => {
                            setStarMatrix((prev) => prev.map((r, ri) => (ri === rIdx ? r.map((v, ci) => (ci === cIdx ? !v : v)) : r)));
                            if (!on) {
                              if (harmonyMode === 'drum') engineRef?.current?.triggerDrum(DRUM_ROW_MAP[rIdx], null, 0.8, null, true);
                              else fireNoteDirect(midi, 0.85, selectedInst, 0);
                            }
                          }}
                          style={
                            on
                              ? {
                                  borderColor: isHead ? '#FFFFFF' : '#34D399',
                                  backgroundColor: isHead ? theme.accentHex : 'rgba(16, 185, 129, 0.2)',
                                  color: isHead ? '#FFFFFF' : '#6EE7B7'
                                }
                              : undefined
                          }
                          className={`h-9 sm:h-10 rounded-lg border font-mono text-[13px] font-black flex items-center justify-center cursor-pointer transition-colors ${
                            isHead && !on ? 'border-amber-400/60 bg-amber-400/10' : ''
                          } ${!on ? 'border-zinc-800 bg-zinc-900/60 text-zinc-700 hover:border-zinc-600' : ''}`}
                        >
                          {on ? '*' : '·'}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: NUMBER PATTERNS (행 수 3~6 + 셀 숫자 편집 + 직접 숫자열 입력) */}
      {/* ===================================================================== */}
      {subTab === 'number' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          <div className="lg:col-span-4 space-y-2">
            {NUMBER_PATTERNS.map((np) => {
              const active = numId === np.id;
              return (
                <button
                  key={np.id}
                  type="button"
                  onClick={() => { setNumId(np.id); setStepIdx(-1); }}
                  style={active ? { borderColor: theme.accentHex } : undefined}
                  className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-0.5 ${theme.panelBg}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[12px] font-mono font-black truncate ${active ? theme.accentText : theme.textPrimary}`}>{np.label}</span>
                    <span className={`text-[10px] font-bold shrink-0 ${theme.textMuted}`}>{np.ko}</span>
                  </div>
                  <p className={`text-[10.5px] leading-snug ${theme.textMuted}`}>{np.desc}</p>
                </button>
              );
            })}
          </div>

          <div className={`lg:col-span-8 p-4 rounded-2xl border space-y-3 ${theme.panelBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10.5px] font-mono font-black ${theme.textPrimary}`}>CUSTOM NUMBER SEQUENCER</span>
                {numId !== 'custom_seq' && (
                  <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-mono ${theme.subPanelBg}`}>
                    <span className={theme.textMuted}>행 수</span>
                    {[3, 4, 5, 6].map((rc) => (
                      <button
                        key={rc}
                        type="button"
                        onClick={() => setNumRowCount(rc)}
                        className={`w-5 h-5 rounded font-black cursor-pointer ${numRowCount === rc ? theme.btnAccent : theme.textMuted}`}
                      >
                        {rc}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {numId !== 'custom_seq' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setNumEditMode((v) => !v)}
                      className={`h-6 px-2.5 rounded-md border text-[10px] font-black inline-flex items-center gap-1 cursor-pointer ${
                        numEditMode ? theme.btnAccent : theme.btnNeutral
                      }`}
                    >
                      <Edit3 className="w-3 h-3" /> {numEditMode ? '클릭: 숫자 +1 편집' : '클릭: 음정 미리듣기'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNumCellOverrides({})}
                      className={`h-6 px-2 rounded-md border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.btnNeutral}`}
                    >
                      <RotateCcw className="w-3 h-3" /> 초기화
                    </button>
                  </>
                )}
              </div>
            </div>

            {numId === 'custom_seq' && (
              <div className="space-y-1.5">
                <label className={`text-[10.5px] font-bold block ${theme.textMuted}`}>
                  직접 숫자열 입력 (띄어쓰기/쉼표 구분 · <strong>0 = 쉼표</strong>, <strong>1~12 = 음계 도수</strong>)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={customSeqText}
                    onChange={(e) => setCustomSeqText(e.target.value)}
                    placeholder="예: 1 3 5 3 2 4 6 5 0 1 5 8"
                    className={`flex-1 h-9 px-3 rounded-xl border font-mono text-[12.5px] font-bold outline-none ${theme.inputBg}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const rnd = Array.from({ length: 12 }, () => (Math.random() < 0.15 ? 0 : 1 + Math.floor(Math.random() * 8)));
                      setCustomSeqText(rnd.join(' '));
                    }}
                    className={`h-9 px-3 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 ${theme.btnNeutral}`}
                  >
                    <Dice5 className="w-3.5 h-3.5" /> 랜덤 수열
                  </button>
                </div>
              </div>
            )}

            <div className={`p-4 rounded-xl border space-y-2 flex flex-col items-center justify-center min-h-[250px] overflow-x-auto ${theme.oledBg}`}>
              {(() => {
                let flatCursor = 0;
                return numRows.map((r, rIdx) => (
                  <div key={rIdx} className="flex items-center justify-center gap-1.5 flex-wrap">
                    {r.map((val, cIdx) => {
                      const myFlatIdx = flatCursor++;
                      const isCur = isPlaying && stepIdx === myFlatIdx;
                      const isRest = val === 0;
                      const noteMidi = !isRest ? numberScale[Math.abs(val - 1) % numberScale.length] : null;
                      const noteName = noteMidi !== null ? NOTE_NAMES[noteMidi % 12] : 'REST';

                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => {
                            if (numId !== 'custom_seq' && numEditMode) {
                              const nextVal = numId === 'zero_one' ? (val === 0 ? 1 : 0) : (val + 1) % 9;
                              setNumCellOverrides((p) => ({ ...p, [`${numId}_${rIdx}_${cIdx}`]: nextVal }));
                              if (nextVal > 0) fireNoteDirect(numberScale[(nextVal - 1) % numberScale.length], 0.82, selectedInst, 0);
                            } else if (noteMidi !== null) {
                              fireNoteDirect(noteMidi, 0.85, selectedInst, 0);
                            }
                          }}
                          onContextMenu={(e) => {
                            if (numId === 'custom_seq') return;
                            e.preventDefault();
                            setNumCellOverrides((p) => ({ ...p, [`${numId}_${rIdx}_${cIdx}`]: 0 }));
                          }}
                          style={
                            isCur
                              ? { backgroundColor: theme.accentHex, borderColor: '#FFFFFF', color: '#FFFFFF' }
                              : !isRest
                              ? { borderColor: '#34D399', backgroundColor: 'rgba(16,185,129,0.18)', color: '#A7F3D0' }
                              : undefined
                          }
                          className={`w-11 h-11 rounded-lg border font-mono flex flex-col items-center justify-center cursor-pointer transition-transform ${
                            isCur ? 'scale-110 shadow-lg' : ''
                          } ${isRest && !isCur ? 'border-zinc-700 bg-zinc-900 text-zinc-500' : ''}`}
                          title={numId !== 'custom_seq' ? '좌클릭: 숫자 +1 (우클릭: 0 쉼표)' : `음정: ${noteName}`}
                        >
                          <span className="text-[13px] font-black leading-none">{val}</span>
                          <span className={`text-[8px] mt-0.5 ${isCur ? 'text-white/90' : 'opacity-65'}`}>{noteName}</span>
                        </button>
                      );
                    })}
                  </div>
                ));
              })()}
            </div>

            <div className={`text-[10.5px] ${theme.textMuted}`}>
              팁: 각 숫자를 클릭하면 <strong>0(쉼표) → 1 → 2 ... → 8</strong> 순으로 바로 바꿀 수 있고, 우클릭하면 즉시 <strong>0(쉼표)</strong>으로 비워집니다.
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: TREE TRAVERSAL (노드 음정 튜닝 · 노드 뮤트 · 커스텀 경로 기록) */}
      {/* ===================================================================== */}
      {subTab === 'tree' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          <div className="lg:col-span-4 space-y-2">
            {TREE_MODES.map((tm) => {
              const active = treeId === tm.id;
              const ord = tm.id === 'custom' ? treeCustomPath : tm.order;
              return (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => {
                    setTreeId(tm.id);
                    if (tm.id === 'custom') setTreeClickAction('path');
                    setStepIdx(-1);
                  }}
                  style={active ? { borderColor: theme.accentHex } : undefined}
                  className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-0.5 ${theme.panelBg}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[12px] font-mono font-black truncate ${active ? theme.accentText : theme.textPrimary}`}>{tm.label}</span>
                    <span className="text-[9.5px] font-mono text-emerald-500 font-bold shrink-0">{ord.slice(0, 7).join('→')}</span>
                  </div>
                  <p className={`text-[10.5px] leading-snug ${theme.textMuted}`}>{tm.desc}</p>
                </button>
              );
            })}
          </div>

          <div className={`lg:col-span-8 p-4 rounded-2xl border grid grid-cols-1 md:grid-cols-12 gap-4 items-center ${theme.panelBg}`}>
            <div className="md:col-span-7 space-y-2.5 min-w-0">
              {/* 노드 클릭 동작 선택기 */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className={`inline-flex p-0.5 rounded-lg border text-[10px] font-bold ${theme.subPanelBg}`}>
                  {[
                    { id: 'preview', label: '미리듣기' },
                    { id: 'path', label: '경로 추가' },
                    { id: 'mute', label: '노드 뮤트' },
                    { id: 'tune', label: '노드 튜닝' }
                  ].map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => {
                        setTreeClickAction(act.id);
                        if (act.id === 'path') setTreeId('custom');
                      }}
                      className={`h-6 px-2 rounded cursor-pointer ${treeClickAction === act.id ? theme.btnAccent : theme.textMuted}`}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
                {treeId === 'custom' && (
                  <button
                    type="button"
                    onClick={() => setTreeCustomPath([])}
                    className={`h-6 px-2 rounded border text-[10px] font-bold cursor-pointer ${theme.btnNeutral}`}
                  >
                    경로 비우기
                  </button>
                )}
              </div>

              <div className={`p-3.5 rounded-xl border ${theme.oledBg}`}>
                <svg viewBox="0 0 320 205" className="w-full h-[205px] select-none">
                  {TREE_EDGES.map(([fromId, toId]) => {
                    const n1 = DEFAULT_TREE_NODES.find((n) => n.id === fromId);
                    const n2 = DEFAULT_TREE_NODES.find((n) => n.id === toId);
                    if (!n1 || !n2) return null;
                    const visitedIdx = stepIdx >= 0 ? activeTreeOrder.indexOf(toId) : -1;
                    const isVisited = visitedIdx >= 0 && visitedIdx <= stepIdx;
                    return (
                      <line
                        key={`${fromId}_${toId}`}
                        x1={n1.x} y1={n1.y} x2={n2.x} y2={n2.y}
                        stroke={isVisited ? theme.accentHex : '#334155'}
                        strokeWidth={isVisited ? 2.6 : 1.6}
                      />
                    );
                  })}
                  {DEFAULT_TREE_NODES.map((n) => {
                    const isMutedNode = Boolean(treeMutedNodes[n.id]);
                    const isCur = isPlaying && activeTreeOrder[stepIdx] === n.id;
                    const isSelected = selectedTreeNode === n.id;
                    const midi = sevenNoteScale[n.slot % sevenNoteScale.length] + (treeNodeSemis[n.id] || 0);
                    const noteName = NOTE_NAMES[((midi % 12) + 12) % 12];
                    return (
                      <g
                        key={n.id}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedTreeNode(n.id);
                          if (treeClickAction === 'path') {
                            setTreeId('custom');
                            setTreeCustomPath((p) => [...p, n.id].slice(-12));
                            fireNoteDirect(midi, 0.85, selectedInst, 0);
                          } else if (treeClickAction === 'mute') {
                            setTreeMutedNodes((p) => ({ ...p, [n.id]: !p[n.id] }));
                          } else {
                            fireNoteDirect(midi, 0.85, selectedInst, 0);
                          }
                        }}
                      >
                        <circle
                          cx={n.x} cy={n.y} r={isCur ? 21 : 18}
                          fill={isCur ? theme.accentHex : isMutedNode ? '#18181B' : isSelected ? 'rgba(56,189,248,0.22)' : '#141720'}
                          stroke={isCur ? '#FFFFFF' : isMutedNode ? '#EF4444' : isSelected ? '#38BDF8' : '#475569'}
                          strokeDasharray={isMutedNode ? '3 3' : undefined}
                          strokeWidth={isCur || isSelected ? 2.4 : 1.8}
                        />
                        <text x={n.x} y={n.y - 1} textAnchor="middle" fill={isMutedNode ? '#71717A' : '#FFFFFF'} fontSize="12" fontWeight="900" fontFamily="monospace">{n.id}</text>
                        <text x={n.x} y={n.y + 11} textAnchor="middle" fill={isCur ? '#111214' : isMutedNode ? '#EF4444' : '#94A3B8'} fontSize="8.5" fontWeight="700" fontFamily="monospace">
                          {isMutedNode ? 'MUTE' : noteName}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* 순회 경로 큐 (클릭으로 삭제 가능 - Custom일 때) */}
                <div className="flex items-center justify-center gap-1 flex-wrap pt-2 border-t border-white/10">
                  {activeTreeOrder.map((nid, idx) => {
                    const isCur = isPlaying && stepIdx === idx;
                    return (
                      <button
                        key={`${nid}_${idx}`}
                        type="button"
                        onClick={() => {
                          if (treeId === 'custom' && activeTreeOrder.length > 1) {
                            setTreeCustomPath((p) => p.filter((_, i) => i !== idx));
                          }
                        }}
                        style={isCur ? { backgroundColor: theme.accentHex, borderColor: '#FFFFFF', color: '#FFFFFF' } : undefined}
                        className={`w-7 h-7 rounded-md border font-mono text-[11px] font-black flex items-center justify-center cursor-pointer ${
                          !isCur ? 'bg-zinc-900 border-zinc-700 text-zinc-300' : ''
                        }`}
                        title={treeId === 'custom' ? '클릭하면 경로에서 제거' : nid}
                      >
                        {nid}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 선택 노드 정밀 튜닝 패널 */}
            <div className="md:col-span-5 space-y-3 min-w-0">
              <div className={`p-3 rounded-xl border space-y-2.5 ${theme.subPanelBg}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-mono font-black inline-flex items-center gap-1.5 ${theme.textPrimary}`}>
                    <Sliders className={`w-3.5 h-3.5 ${theme.accentText}`} /> NODE [{selectedTreeNode}] 튜닝
                  </span>
                  <button
                    type="button"
                    onClick={() => setTreeMutedNodes((p) => ({ ...p, [selectedTreeNode]: !p[selectedTreeNode] }))}
                    className={`h-6 px-2 rounded border text-[10px] font-black inline-flex items-center gap-1 cursor-pointer ${
                      treeMutedNodes[selectedTreeNode] ? 'bg-[#DC2626] border-[#B91C1C] text-white' : theme.btnNeutral
                    }`}
                  >
                    <VolumeX className="w-3 h-3" /> {treeMutedNodes[selectedTreeNode] ? '뮤트됨' : '건너뛰기'}
                  </button>
                </div>

                <label className="space-y-1 block text-[10.5px] font-mono">
                  <span className="flex justify-between">
                    <span className={theme.textMuted}>반음 미세 튜닝</span>
                    <span className={`font-black ${theme.accentText}`}>
                      {(treeNodeSemis[selectedTreeNode] || 0) > 0 ? `+${treeNodeSemis[selectedTreeNode]}` : treeNodeSemis[selectedTreeNode] || 0} st
                    </span>
                  </span>
                  <input
                    type="range" min={-12} max={12} step={1}
                    value={treeNodeSemis[selectedTreeNode] || 0}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTreeNodeSemis((p) => ({ ...p, [selectedTreeNode]: val }));
                      const nObj = DEFAULT_TREE_NODES.find((x) => x.id === selectedTreeNode);
                      if (nObj) fireNoteDirect(sevenNoteScale[nObj.slot % sevenNoteScale.length] + val, 0.85, selectedInst, 0);
                    }}
                    className="hms-slider w-full"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setTreeNodeSemis({ A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, G: 0 });
                    setTreeMutedNodes({});
                  }}
                  className={`w-full h-7 rounded-lg border text-[10.5px] font-bold cursor-pointer ${theme.btnNeutral}`}
                >
                  모든 노드 튜닝 · 뮤트 초기화
                </button>
              </div>

              <div className={`p-2.5 rounded-xl border text-[10.5px] flex items-center gap-2 ${theme.subPanelBg} ${theme.textMuted}`}>
                <Sparkles className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                <span>기준음 {Math.round(midiToFreq(sevenNoteScale[1] || 60))}Hz · 상단 [경로 추가]에서 노드 클릭 시 나만의 순회 멜로디 완성</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. 내 커스텀 패턴 영구 저장 / 불러오기 뱅크 (모든 튜닝 값 100% 보존) */}
      {/* ===================================================================== */}
      <section className={`p-3 rounded-2xl border space-y-2.5 ${theme.panelBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`text-[11px] font-mono font-black tracking-wider ${theme.textPrimary}`}>
            MY CUSTOM PATTERNS ({savedPatterns.length}) · 현재 튜닝 그대로 저장
          </span>
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <input
              type="text"
              value={saveNameInput}
              onChange={(e) => setSaveNameInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveCustomLabPattern()}
              placeholder="내 패턴 이름 (예: 기도회 왕복 아르프)"
              className={`flex-1 sm:w-56 h-8 px-2.5 rounded-lg border text-[11px] outline-none ${theme.inputBg}`}
            />
            <button
              type="button"
              onClick={handleSaveCustomLabPattern}
              className={`h-8 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap ${theme.btnAccent}`}
            >
              <Save className="w-3.5 h-3.5" /> 내 패턴 저장
            </button>
          </div>
        </div>

        {savedPatterns.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {savedPatterns.map((sp) => (
              <div key={sp.id} className={`inline-flex items-center rounded-lg border overflow-hidden ${theme.subPanelBg}`}>
                <button
                  type="button"
                  onClick={() => handleLoadSavedPattern(sp)}
                  className={`h-7 px-2.5 text-[11px] font-bold hover:opacity-80 cursor-pointer ${theme.textPrimary}`}
                >
                  {sp.name} <span className={`text-[9.5px] font-mono ml-1 ${theme.textMuted}`}>({sp.subTab})</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSavedPattern(sp.id)}
                  className={`h-7 px-1.5 border-l ${theme.border} ${theme.textMuted} hover:text-red-400 cursor-pointer`}
                  title="삭제"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
