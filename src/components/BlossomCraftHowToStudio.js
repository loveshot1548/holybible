// src/components/BlossomCraftHowToStudio.js
// 블라썸 아틀리에 — 제스모나이트(AC100 2.5:1) · 발포세라믹 Smart 배경제거 · How-To 제작 시퀀스 · 배합 계산기 · PT/릴스 영상화 스튜디오
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calculator,
  Check,
  Copy,
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  Layers,
  Maximize2,
  Move,
  PanelLeft,
  PanelRight,
  Pause,
  PenTool,
  Play,
  Plus,
  Printer,
  Repeat,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  Upload,
  Video,
  Wand2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

// ============================================================================
// [1] 공예별 How-To 표준 공정 템플릿 & PBR 스튜디오 배경
// ============================================================================
const CRAFT_RECIPES = {
  jesmonite: {
    id: 'jesmonite',
    label: '제스모나이트 (AC100)',
    badge: 'JESMONITE AC100 · 2.5:1',
    accent: '#0F766E',
    defaultTitle: '테라조 제스모나이트 오벌 트레이',
    steps: [
      { id: 'js_1', stage: 'STEP 01', title: 'AC100 2.5:1 정밀 계량', duration: '3분', badge: '파우더 2.5 : 액체 1', tip: '전자저울로 베이스 파우더와 리퀴드를 정확히 2.5:1 무게비로 계량합니다.', warn: '피그먼트는 총 중량의 2% 이하로 넣어야 경화 불량을 막습니다.' },
      { id: 'js_2', stage: 'STEP 02', title: '조색 · 테라조 칩 배합', duration: '4분', badge: '기포 최소화 교반', tip: '스패출러로 바닥을 긁듯 천천히 1분간 저어 덩어리를 풀고 테라조 칩(25%)을 섞습니다.', warn: '빠르게 휘저으면 미세 기포가 과다 발생합니다.' },
      { id: 'js_3', stage: 'STEP 03', title: '실리콘 몰드 주입 · 탈기', duration: '3분', badge: '몰드 톡톡 2분', tip: '몰드 한쪽에서 얇게 흘려 붓고, 테이블에 몰드 바닥을 톡톡 쳐 내부 기포를 올려보냅니다.', warn: '가사시간(약 8~10분) 내에 주입을 마쳐야 합니다.' },
      { id: 'js_4', stage: 'STEP 04', title: '발열 경화 · 실리콘 탈형', duration: '30분', badge: '25~35분 경화', tip: '미지근한 발열 반응이 지나고 표면이 단단해지면 몰드 테두리부터 천천히 탈형합니다.', warn: '너무 일찍 탈형하면 모서리가 깨질 수 있습니다.' },
      { id: 'js_5', stage: 'STEP 05', title: '습식 샌딩 · 테라조 결 드러내기', duration: '15분', badge: '#120 → #1200', tip: '물에 적셔 #120 → #220 → #400 → #800 → #1200 순서로 연마해 숨은 칩 단면을 선명하게 살립니다.', warn: '마른 샌딩은 분진이 날리므로 반드시 습식 연마하세요.' },
      { id: 'js_6', stage: 'STEP 06', title: '발수 실러 코팅 · 완성', duration: '10분', badge: '2회 얇게 마감', tip: '물기를 완전 건조한 뒤 아크릴/왁스 실러를 스펀지로 얇게 2회 도포해 생활 방수를 완성합니다.', warn: '실러 도포 후 24시간 완전 양생하면 내구성이 극대화됩니다.' }
    ]
  },
  foaming_ceramic: {
    id: 'foaming_ceramic',
    label: '발포세라믹 오브제',
    badge: 'FOAMING CERAMIC · NO-KILN',
    accent: '#C47B6A',
    defaultTitle: '몽글몽글 발포세라믹 감성 오브제',
    steps: [
      { id: 'fc_1', stage: 'STEP 01', title: '세라믹 파우더 · 발포액 계량', duration: '3분', badge: '비율 정밀 계량', tip: '세라믹 파우더와 전용 발포·경화액을 레시피 비율에 맞춰 정확히 계량합니다.', warn: '습기에 민감하므로 파우더 계량 후 바로 밀봉 보관하세요.' },
      { id: 'fc_2', stage: 'STEP 02', title: '발포 교반 · 기공 밀도 조절', duration: '3분', badge: '텍스처 포인트', tip: '교반 속도와 시간에 따라 몽글몽글한 세라믹 기공의 크기와 입체 질감이 결정됩니다.', warn: '과도한 교반은 거품이 꺼질 수 있으니 점도를 확인하세요.' },
      { id: 'fc_3', stage: 'STEP 03', title: '몰드 주입 · 발포 팽창 대기', duration: '5분', badge: '여유 25% 남기기', tip: '발포 팽창률을 고려해 몰드 높이의 75~80%까지만 채워 넘침을 방지합니다.', warn: '발포가 시작되면 몰드를 흔들거나 건드리지 마세요.' },
      { id: 'fc_4', stage: 'STEP 04', title: '상온 경화 · 조심스러운 탈형', duration: '25분', badge: '가마 없이 완성', tip: '발포가 멈추고 표면이 단단하게 굳으면 실리콘 몰드를 뒤집듯 천천히 분리합니다.', warn: '얇은 돌출 부위는 손끝으로 지탱하며 탈형하세요.' },
      { id: 'fc_5', stage: 'STEP 05', title: '바닥 수평 · 모서리 정돈', duration: '8분', badge: '부드러운 사포질', tip: '고운 사포로 바닥면 수평을 맞추고 날카로운 캐스팅 엣지를 부드럽게 정돈합니다.', warn: '기공 특유의 몽글한 질감이 뭉개지지 않게 살살 다듬으세요.' },
      { id: 'fc_6', stage: 'STEP 06', title: '방수 코팅 · 인테리어 세팅', duration: '10분', badge: '실러 마감 완성', tip: '완전 건조 후 전용 매트 실러로 코팅해 오염을 방지하고 인테리어 오브제로 마무리합니다.', warn: '물기가 닿는 트레이 용도는 2회 이상 방수 코팅을 권장합니다.' }
    ]
  }
};

const STUDIO_BACKDROPS = [
  { id: 'travertine', label: '트래버틴 석재', c1: '#F2ECE2', c2: '#E2D7C6', dark: false },
  { id: 'warm_linen', label: '내추럴 린넨', c1: '#F5F0E7', c2: '#E7DDD0', dark: false },
  { id: 'sage_plaster', label: '세이지 미장', c1: '#EDF3EE', c2: '#D9E4DB', dark: false },
  { id: 'oak_wood', label: '화이트 오크', c1: '#ECE0CE', c2: '#D9C5AA', dark: false },
  { id: 'dark_gallery', label: '다크 갤러리', c1: '#23252C', c2: '#111318', dark: true }
];

// ============================================================================
// [2] Smart 배경제거 엔진 (다중 테두리 클러스터링 + 중앙 피사체 보존 + 1px 알파 페더링)
// ============================================================================
function smartCutoutProductPhoto(imgEl, tolerance = 38, featherPasses = 1, maxSide = 780) {
  const sw = imgEl.naturalWidth || imgEl.width || 400;
  const sh = imgEl.naturalHeight || imgEl.height || 400;
  const sc = Math.min(1, maxSide / Math.max(sw, sh));
  const w = Math.max(32, Math.round(sw * sc));
  const h = Math.max(32, Math.round(sh * sc));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imgEl, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // 테두리 24개 포인트에서 배경 대표 색 샘플링
  const borderSeeds = [];
  for (let i = 0; i < 6; i++) {
    const fx = Math.round(((i + 0.5) / 6) * (w - 1));
    const fy = Math.round(((i + 0.5) / 6) * (h - 1));
    borderSeeds.push([fx, 0], [fx, h - 1], [0, fy], [w - 1, fy]);
  }
  borderSeeds.push([0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]);

  const bgMask = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  const tolDist = tolerance * 1.48;

  borderSeeds.forEach(([sx, sy]) => {
    const sIdx = sy * w + sx;
    if (bgMask[sIdx]) return;
    const sp = sIdx * 4;
    if (d[sp + 3] < 25) {
      bgMask[sIdx] = 1;
    }
    const sr = d[sp], sg = d[sp + 1], sb = d[sp + 2];
    const isTrans = d[sp + 3] < 25;
    let head = 0, tail = 0;
    bgMask[sIdx] = 1;
    q[tail++] = sIdx;
    while (head < tail) {
      const p = q[head++];
      const x = p % w, y = (p - x) / w;
      const nbs = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (let k = 0; k < 4; k++) {
        const ni = nbs[k];
        if (ni < 0 || bgMask[ni]) continue;
        const o = ni * 4;
        if (d[o + 3] < 25) {
          bgMask[ni] = 1; q[tail++] = ni;
        } else if (!isTrans) {
          // 씨드 색 + 인접 픽셀 변화율 동시 체크 -> 제품 본체 침범 방지!
          const seedDist = Math.hypot(d[o] - sr, d[o + 1] - sg, d[o + 2] - sb);
          const adjDist = Math.hypot(d[o] - d[p * 4], d[o + 1] - d[p * 4 + 1], d[o + 2] - d[p * 4 + 2]);
          if (seedDist <= tolDist && adjDist <= Math.max(22, tolerance * 0.72)) {
            bgMask[ni] = 1;
            q[tail++] = ni;
          }
        }
      }
    }
  });

  // 전경 컴포넌트 분석 -> 가장 크고 중앙에 가까운 주 제품 컴포넌트 + 인접 소품 유지, 떠다니는 잡티 제거
  const fgLbl = new Int32Array(w * h);
  let curL = 0;
  let maxArea = 0;
  const comps = [];
  for (let i = 0; i < w * h; i++) {
    if (bgMask[i] || fgLbl[i]) continue;
    curL++;
    let head = 0, tail = 0;
    fgLbl[i] = curL;
    q[tail++] = i;
    while (head < tail) {
      const p = q[head++];
      const x = p % w, y = (p - x) / w;
      if (x > 0 && !bgMask[p - 1] && !fgLbl[p - 1]) { fgLbl[p - 1] = curL; q[tail++] = p - 1; }
      if (x < w - 1 && !bgMask[p + 1] && !fgLbl[p + 1]) { fgLbl[p + 1] = curL; q[tail++] = p + 1; }
      if (y > 0 && !bgMask[p - w] && !fgLbl[p - w]) { fgLbl[p - w] = curL; q[tail++] = p - w; }
      if (y < h - 1 && !bgMask[p + w] && !fgLbl[p + w]) { fgLbl[p + w] = curL; q[tail++] = p + w; }
    }
    comps.push({ id: curL, area: tail });
    if (tail > maxArea) maxArea = tail;
  }

  const keepSet = new Set();
  comps.forEach((cm) => {
    if (cm.area >= Math.max(80, maxArea * 0.035)) keepSet.add(cm.id);
  });

  const alphaMap = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    alphaMap[i] = keepSet.has(fgLbl[i]) ? d[i * 4 + 3] / 255 : 0;
  }

  // 경계 알파 페더링 (실사 합성 시 딱딱한 테두리 없이 자연스럽게!)
  for (let pass = 0; pass < featherPasses; pass++) {
    const nextA = new Float32Array(alphaMap);
    for (let y = 1; y < h - 1; y++) {
      const off = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = off + x;
        const a0 = alphaMap[i];
        const sumN = alphaMap[i - 1] + alphaMap[i + 1] + alphaMap[i - w] + alphaMap[i + w];
        if (a0 > 0 && sumN < 3.6) {
          nextA[i] = (a0 * 2 + sumN) / 6;
        }
      }
    }
    alphaMap.set(nextA);
  }

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const aVal = Math.round(alphaMap[i] * 255);
      d[i * 4 + 3] = aVal;
      if (aVal > 18) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) return c.toDataURL('image/png');
  const pad = 12;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const cw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - sy, maxY - minY + 1 + pad * 2);
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  out.getContext('2d').drawImage(c, sx, sy, cw, ch, 0, 0, cw, ch);
  return out.toDataURL('image/png');
}

function easeOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

export default function BlossomCraftHowToStudio({
  initialCraftType = 'jesmonite',
  title = '',
  isDark = false,
  onNotify = null,
  onClose = null
}) {
  const rootRef = useRef(null);
  const canvasBoxRef = useRef(null);
  const canvasRef = useRef(null);
  const videoCanvasRef = useRef(null);
  const stepPhotoInputRef = useRef(null);
  const batchPhotoInputRef = useRef(null);
  const customBgInputRef = useRef(null);

  const [rootW, setRootW] = useState(1280);
  const [boxPx, setBoxPx] = useState({ w: 720, h: 560 });
  const [leftW, setLeftW] = useState(262);
  const [rightW, setRightW] = useState(304);
  const [layoutBarOpen, setLayoutBarOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState('');
  const resizeDragRef = useRef(null);

  // 공예 종류 (제스모나이트 ↔ 발포세라믹)
  const [craftType, setCraftType] = useState(initialCraftType === 'foaming_ceramic' ? 'foaming_ceramic' : 'jesmonite');
  const recipeMeta = CRAFT_RECIPES[craftType] || CRAFT_RECIPES.jesmonite;

  const [docTitle, setDocTitle] = useState(() => title || recipeMeta.defaultTitle);
  const [steps, setSteps] = useState(() =>
    recipeMeta.steps.map((s) => ({
      ...s,
      rawSrc: '',
      cutoutSrc: '',
      useCutout: true,
      scale: 1.0,
      offsetX: 0,
      offsetY: 0,
      pins: [] // [{ id, rx, ry, label }]
    }))
  );
  const [selectedStepIdx, setSelectedStepIdx] = useState(0);
  const [rightTab, setRightTab] = useState('formula'); // 'formula' | 'handout' | 'video'

  // Smart 배경제거 & 커스텀 배경 상태
  const [cutoutTol, setCutoutTol] = useState(38);
  const [cutoutFeather, setCutoutFeather] = useState(1);
  const [studioBackdropId, setStudioBackdropId] = useState('travertine');
  const [customBgUrl, setCustomBgUrl] = useState('');
  const [customBgBlur, setCustomBgBlur] = useState(0);

  // 캔버스 인터랙션 모드
  const [canvasMode, setCanvasMode] = useState('edit'); // 'edit' | 'simulate'
  const [editTool, setEditTool] = useState('move'); // 'move' | 'pin'
  const [simStyle, setSimStyle] = useState('morph_stack'); // 'morph_stack' (차례차례 합쳐지며 변신) | 'split_howto' (구조 카드 동시 표시)
  const [showPins, setShowPins] = useState(true);
  const dragRef = useRef(null);

  // 제스모나이트 / 발포세라믹 정밀 배합·경화 계산기 상태
  const [moldVolMl, setMoldVolMl] = useState(160);
  const [studentCount, setStudentCount] = useState(1);
  const [terrazzoRatioPct, setTerrazzoRatioPct] = useState(25);
  const [pigmentPct, setPigmentPct] = useState(1.5);
  const [foamExpandPct, setFoamExpandPct] = useState(22);
  const [copiedFormula, setCopiedFormula] = useState(false);

  // A4 레시피 & 브랜딩
  const [studioName, setStudioName] = useState('블라썸토퍼 아틀리에');
  const [brandHandle, setBrandHandle] = useState('@blossom_topper_');

  // 연속 시뮬레이션 & 16:9/9:16 영상 녹화 (단일 Ref 기반)
  const [ptPlaying, setPtPlaying] = useState(false);
  const [ptSpeed, setPtSpeed] = useState(1);
  const [ptLoopAll, setPtLoopAll] = useState(true);
  const [simTimeSec, setSimTimeSec] = useState(0);
  const simTimeRef = useRef(0);
  const [exportAspect, setExportAspect] = useState('9:16');
  const [recording, setRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);

  // 이미지 캐시
  const imgCacheRef = useRef({});
  const customBgImgRef = useRef(null);
  const [, setImgTick] = useState(0);

  const notify = useCallback((m) => { if (typeof onNotify === 'function') onNotify(m); }, [onNotify]);
  const isDesktop = rootW >= 960;
  const safeIdx = Math.max(0, Math.min(selectedStepIdx, Math.max(0, steps.length - 1)));
  const activeStep = steps[safeIdx] || steps[0];

  // 공예 모드 전환 시 표준 레시피 교체
  const switchCraftType = (nextType) => {
    if (nextType === craftType) return;
    const meta = CRAFT_RECIPES[nextType];
    setCraftType(nextType);
    setDocTitle(meta.defaultTitle);
    setSteps(meta.steps.map((s) => ({ ...s, rawSrc: '', cutoutSrc: '', useCutout: true, scale: 1.0, offsetX: 0, offsetY: 0, pins: [] })));
    setSelectedStepIdx(0);
    setSimTimeClamped(0);
    notify(`[${meta.label}] 전용 How-To 시퀀스 & 배합 엔진으로 전환되었습니다.`);
  };

  // 이미지 캐시 로드
  useEffect(() => {
    steps.forEach((st) => {
      [st.rawSrc, st.cutoutSrc].forEach((src) => {
        if (src && !imgCacheRef.current[src]) {
          const im = new Image();
          im.onload = () => setImgTick((t) => t + 1);
          im.src = src;
          imgCacheRef.current[src] = im;
        }
      });
    });
  }, [steps]);

  useEffect(() => {
    if (!customBgUrl) { customBgImgRef.current = null; setImgTick((t) => t + 1); return; }
    const im = new Image();
    im.onload = () => { customBgImgRef.current = im; setImgTick((t) => t + 1); };
    im.src = customBgUrl;
  }, [customBgUrl]);

  // ResizeObserver
  useEffect(() => {
    const r = rootRef.current;
    if (!r || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((e) => { const w = e[0]?.contentRect?.width; if (w > 0) setRootW(Math.round(w)); });
    ro.observe(r);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvasBoxRef.current;
    if (!c || typeof ResizeObserver === 'undefined') return undefined;
    const upd = () => setBoxPx({ w: Math.max(240, Math.floor(c.clientWidth)), h: Math.max(220, Math.floor(c.clientHeight)) });
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(c);
    return () => ro.disconnect();
  }, [leftW, rightW, isDesktop]);

  useEffect(() => {
    const onMove = (e) => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      const dx = e.clientX - rz.sx;
      if (rz.side === 'left') setLeftW(Math.max(44, Math.min(400, rz.sw + dx)));
      else setRightW(Math.max(44, Math.min(440, rz.sw - dx)));
    };
    const onUp = () => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      resizeDragRef.current = null;
      document.body.style.cursor = '';
      if (rz.side === 'left') setLeftW((w) => (w <= 96 ? 44 : Math.max(185, w)));
      else setRightW((w) => (w <= 108 ? 44 : Math.max(240, w)));
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  // 시뮬레이션 연속 타임라인 (각 단계 2.2초)
  const simTimeline = useMemo(() => {
    const items = [];
    let cur = 0;
    steps.forEach((st, idx) => {
      const dur = 2.2;
      items.push({ idx, st, startSec: cur, endSec: cur + dur, dur });
      cur += dur;
    });
    return { items, totalSec: Math.max(0.5, cur) };
  }, [steps]);

  const activeSimInfo = useMemo(() => {
    const t = Math.max(0, Math.min(simTimeline.totalSec, simTimeSec));
    for (let i = 0; i < simTimeline.items.length; i++) {
      const it = simTimeline.items[i];
      if (t < it.endSec || i === simTimeline.items.length - 1) {
        return { idx: i, prog: Math.max(0, Math.min(1, (t - it.startSec) / it.dur)), st: it.st };
      }
    }
    return { idx: 0, prog: 1, st: steps[0] };
  }, [simTimeline, simTimeSec, steps]);

  const setSimTimeClamped = useCallback((nextT) => {
    const c = Math.max(0, Math.min(simTimeline.totalSec, nextT));
    simTimeRef.current = c;
    setSimTimeSec(c);
  }, [simTimeline.totalSec]);

  // 60fps 시뮬레이션 루프
  useEffect(() => {
    if (!ptPlaying || recording) return undefined;
    if (canvasMode !== 'simulate' && rightTab !== 'video') return undefined;
    lastTsRef.current = performance.now();
    let alive = true;
    const tick = (now) => {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTsRef.current) / 1000));
      lastTsRef.current = now;
      let nxt = simTimeRef.current + dt * ptSpeed;
      if (nxt >= simTimeline.totalSec) {
        if (ptLoopAll) nxt = 0;
        else {
          nxt = simTimeline.totalSec;
          simTimeRef.current = nxt;
          setSimTimeSec(nxt);
          setPtPlaying(false);
          return;
        }
      }
      simTimeRef.current = nxt;
      setSimTimeSec(nxt);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { alive = false; if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [ptPlaying, ptSpeed, ptLoopAll, recording, canvasMode, rightTab, simTimeline.totalSec]);

  // 정밀 배합 · 원가 계산기 (제스모나이트 AC100 2.5:1 / 발포세라믹 팽창률 반영)
  const formulaCalc = useMemo(() => {
    const qty = Math.max(1, Number(studentCount) || 1);
    const vol = Math.max(20, Number(moldVolMl) || 160);
    if (craftType === 'jesmonite') {
      // AC100 밀도 약 1.75g/ml -> 1개 총 혼합 중량
      const totalMixG = Math.round(vol * 1.75);
      const liquidG = Math.round(totalMixG / 3.5);
      const baseG = Math.round(liquidG * 2.5);
      const pigmentG = Number(((totalMixG * Math.min(2.0, Number(pigmentPct) || 1.5)) / 100).toFixed(1));
      const terrazzoG = Math.round((totalMixG * Math.max(0, Number(terrazzoRatioPct) || 0)) / 100);
      const unitCost = Math.round(baseG * 9 + liquidG * 16 + terrazzoG * 10 + 750);
      return {
        rows: [
          { label: 'AC100 베이스 파우더', single: `${baseG}g`, total: `${(baseG * qty).toLocaleString()}g` },
          { label: 'AC100 리퀴드 액체 (2.5:1)', single: `${liquidG}g`, total: `${(liquidG * qty).toLocaleString()}g` },
          { label: `피그먼트 (${pigmentPct}% · 상한 2%)`, single: `${pigmentG}g`, total: `${(pigmentG * qty).toFixed(1)}g` },
          { label: `테라조 칩 (${terrazzoRatioPct}%)`, single: `${terrazzoG}g`, total: `${(terrazzoG * qty).toLocaleString()}g` }
        ],
        unitCost,
        batchCost: unitCost * qty,
        summaryLine: `1개 기준 파우더 ${baseG}g + 리퀴드 ${liquidG}g + 칩 ${terrazzoG}g`
      };
    }
    // 발포세라믹: 팽창률(foamExpandPct%) 역산해 몰드 주입량 산출!
    const pourVolMl = Math.round(vol / (1 + Math.max(0, Number(foamExpandPct) || 20) / 100));
    const powderG = Math.round(pourVolMl * 1.12);
    const activatorG = Math.round(powderG * 0.42);
    const unitCost = Math.round(powderG * 14 + activatorG * 22 + 800);
    return {
      rows: [
        { label: `권장 몰드 주입량 (팽창 +${foamExpandPct}%)`, single: `${pourVolMl}ml`, total: `${(pourVolMl * qty).toLocaleString()}ml` },
        { label: '발포 세라믹 파우더', single: `${powderG}g`, total: `${(powderG * qty).toLocaleString()}g` },
        { label: '전용 발포 · 경화액', single: `${activatorG}g`, total: `${(activatorG * qty).toLocaleString()}g` },
        { label: '매트 방수 실러 (2회)', single: '약 5ml', total: `약 ${5 * qty}ml` }
      ],
      unitCost,
      batchCost: unitCost * qty,
      summaryLine: `1개 기준 주입 ${pourVolMl}ml · 파우더 ${powderG}g + 발포액 ${activatorG}g`
    };
  }, [craftType, moldVolMl, studentCount, terrazzoRatioPct, pigmentPct, foamExpandPct]);

  // 단일 단계 사진 업로드 + 자동 Smart 배경제거!
  const handleUploadStepPhoto = (file, targetIdx = safeIdx) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const im = new Image();
      im.onload = () => {
        const cutUrl = smartCutoutProductPhoto(im, cutoutTol, cutoutFeather, 780);
        setSteps((prev) => prev.map((st, i) => (i === targetIdx ? { ...st, rawSrc: rawUrl, cutoutSrc: cutUrl, useCutout: true } : st)));
        notify(`✨ [${steps[targetIdx]?.stage}] Smart 배경제거 완료! 제품만 깔끔하게 추출되었습니다.`);
      };
      im.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  // 여러 단계 사진 한 번에 일괄 업로드 + 일괄 Smart 배경제거!
  const handleBatchUploadPhotos = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    notify(`✨ 제작 과정 사진 ${files.length}장 Smart 배경제거 분석 중...`);
    const results = [];
    for (let i = 0; i < files.length; i++) {
      const rawUrl = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.readAsDataURL(files[i]); });
      const cutUrl = await new Promise((res) => {
        const im = new Image();
        im.onload = () => res(smartCutoutProductPhoto(im, cutoutTol, cutoutFeather, 780));
        im.onerror = () => res(rawUrl);
        im.src = rawUrl;
      });
      results.push({ rawUrl, cutUrl, name: files[i].name.replace(/\.[^.]+$/, '') });
    }
    setSteps((prev) => {
      const copy = [...prev];
      results.forEach((r, i) => {
        if (i < copy.length) {
          copy[i] = { ...copy[i], rawSrc: r.rawUrl, cutoutSrc: r.cutUrl, useCutout: true };
        } else {
          copy.push({
            id: `extra_${Date.now()}_${i}`,
            stage: `STEP ${String(i + 1).padStart(2, '0')}`,
            title: r.name,
            duration: '5분',
            badge: '추가 공정',
            tip: '이전 단계에서 이어지는 세부 공정을 진행합니다.',
            warn: '',
            rawSrc: r.rawUrl,
            cutoutSrc: r.cutUrl,
            useCutout: true,
            scale: 1.0, offsetX: 0, offsetY: 0, pins: []
          });
        }
      });
      return copy;
    });
    setSelectedStepIdx(0);
    notify(`✨ 총 ${results.length}단계 사진 Smart 배경제거 + 시퀀스 자동 배치 완료!`);
  };

  // 현재 단계 Smart 배경제거 재실행 (민감도 조정 시)
  const handleReRunCutout = (targetIdx = safeIdx) => {
    const st = steps[targetIdx];
    if (!st?.rawSrc) return notify('먼저 제작 사진을 올려주세요.');
    const im = new Image();
    im.onload = () => {
      const cutUrl = smartCutoutProductPhoto(im, cutoutTol, cutoutFeather, 780);
      setSteps((prev) => prev.map((x, i) => (i === targetIdx ? { ...x, cutoutSrc: cutUrl, useCutout: true } : x)));
      notify(`Smart 배경제거 재적용 완료 (민감도 ${cutoutTol})`);
    };
    im.src = st.rawSrc;
  };

  // ★ 통합 스테이지 렌더러 (편집 · 차례차례 합쳐지는 시뮬 · 16:9/9:16 영상 공용!)
  const renderHowToFrame = useCallback((targetCanvas, W, H, opts = {}) => {
    if (!targetCanvas) return;
    const dpr = opts.offscreen ? 1 : Math.min(2, window.devicePixelRatio || 1);
    if (targetCanvas.width !== W * dpr || targetCanvas.height !== H * dpr) {
      targetCanvas.width = W * dpr;
      targetCanvas.height = H * dpr;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const isVert = H > W * 1.3;
    const s = Math.min(W, H) / 720;
    const isSim = Boolean(opts.isSim);
    const stepIdx = opts.stepIdx ?? (isSim ? activeSimInfo.idx : safeIdx);
    const prog = opts.prog ?? (isSim ? activeSimInfo.prog : 1);
    const curSt = steps[Math.min(stepIdx, Math.max(0, steps.length - 1))] || steps[0];
    const prevSt = stepIdx > 0 ? steps[stepIdx - 1] : null;
    const bd = STUDIO_BACKDROPS.find((b) => b.id === studioBackdropId) || STUDIO_BACKDROPS[0];

    // 1) 스튜디오 배경 (커스텀 업로드 사진 > PBR 톤 배경)
    if (customBgImgRef.current && customBgImgRef.current.complete && customBgImgRef.current.naturalWidth > 0) {
      const bi = customBgImgRef.current;
      const bsc = Math.max(W / bi.naturalWidth, H / bi.naturalHeight) * (customBgBlur > 0 ? 1.06 : 1);
      const bw = bi.naturalWidth * bsc, bh = bi.naturalHeight * bsc;
      ctx.save();
      if (customBgBlur > 0) ctx.filter = `blur(${Math.round(customBgBlur * s)}px)`;
      ctx.drawImage(bi, (W - bw) / 2, (H - bh) / 2, bw, bh);
      ctx.filter = 'none';
      ctx.restore();
    } else {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, bd.c1);
      g.addColorStop(1, bd.c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // 스튜디오 테이블 수평 그라데이션
      ctx.fillStyle = bd.dark ? 'rgba(255,255,255,0.04)' : 'rgba(255,253,249,0.38)';
      ctx.fillRect(0, H * 0.66, W, H * 0.34);
    }

    const isDarkBg = bd.dark && !customBgImgRef.current;
    const ink = isDarkBg ? '#F8F5EF' : '#1C1917';
    const accent = recipeMeta.accent;

    // 2) 상단 How-To 헤더 바
    const headerH = (isVert ? 102 : 66) * s;
    ctx.fillStyle = isDarkBg ? 'rgba(12,14,18,0.78)' : 'rgba(255,253,249,0.86)';
    ctx.fillRect(0, 0, W, headerH);
    ctx.fillStyle = accent;
    ctx.font = `900 ${Math.round((isVert ? 14 : 11.5) * s)}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(`HOW-TO · ${recipeMeta.badge}`, 24 * s, (isVert ? 34 : 24) * s);
    ctx.fillStyle = ink;
    ctx.font = `900 ${Math.round((isVert ? 24 : 19) * s)}px Pretendard, sans-serif`;
    ctx.fillText(docTitle, 24 * s, (isVert ? 72 : 50) * s);

    // 우측 스텝 배지
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.roundRect(W - 150 * s, (isVert ? 26 : 14) * s, 128 * s, 36 * s, 12 * s); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(14 * s)}px ui-monospace, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${curSt.stage} / ${String(steps.length).padStart(2, '0')}`, W - 86 * s, (isVert ? 44 : 32) * s);
    ctx.textBaseline = 'alphabetic';

    // 3) 중앙 스마트 누끼 제품 스테이지 + 차례차례 합쳐지는 전환!
    const footerH = (isVert ? 220 : 148) * s;
    const stageRect = { x: 28 * s, y: headerH + 14 * s, w: W - 56 * s, h: Math.max(160 * s, H - headerH - footerH - 28 * s) };

    const drawProductForStep = (st, alpha = 1, slideY = 0, scaleBoost = 1) => {
      if (!st) return;
      const src = st.useCutout && st.cutoutSrc ? st.cutoutSrc : st.rawSrc;
      const im = src ? imgCacheRef.current[src] : null;
      if (!im || !im.complete || !im.naturalWidth) return false;

      const baseSc = Math.min((stageRect.w * 0.78) / im.naturalWidth, (stageRect.h * 0.80) / im.naturalHeight);
      const sc = baseSc * (st.scale || 1) * scaleBoost;
      const dw = im.naturalWidth * sc;
      const dh = im.naturalHeight * sc;
      const dx = stageRect.x + (stageRect.w - dw) / 2 + (st.offsetX || 0) * s;
      const dy = stageRect.y + (stageRect.h - dh) / 2 + (st.offsetY || 0) * s + slideY;

      ctx.save();
      ctx.globalAlpha = alpha;
      // 실사 스튜디오 바닥 그림자 (Smart 누끼 제품이 배경 위에 자연스럽게 안착!)
      if (st.useCutout && st.cutoutSrc) {
        ctx.shadowColor = isDarkBg ? 'rgba(0,0,0,0.65)' : 'rgba(34,26,20,0.34)';
        ctx.shadowBlur = 32 * s;
        ctx.shadowOffsetX = 10 * s;
        ctx.shadowOffsetY = 20 * s;
        ctx.drawImage(im, dx, dy, dw, dh);
        ctx.shadowBlur = 8 * s;
        ctx.shadowOffsetX = 2 * s;
        ctx.shadowOffsetY = 5 * s;
        ctx.drawImage(im, dx, dy, dw, dh);
      } else {
        ctx.beginPath(); ctx.roundRect(dx, dy, dw, dh, 18 * s); ctx.clip();
        ctx.drawImage(im, dx, dy, dw, dh);
      }
      ctx.restore();
      return true;
    };

    const enterT = isSim ? easeOutCubic(Math.min(1, prog / 0.36)) : 1;
    let drewAny = false;
    if (isSim && prevSt && prog < 0.36 && simStyle === 'morph_stack') {
      // 이전 단계 제품이 부드럽게 사라지며 다음 단계 제품이 위에서 결합!
      drawProductForStep(prevSt, 1 - enterT * 0.85, 0, 1);
      drewAny = drawProductForStep(curSt, enterT, -(1 - enterT) * 44 * s, 0.94 + enterT * 0.06) || Boolean(prevSt.rawSrc);
    } else {
      drewAny = drawProductForStep(curSt, 1, isSim ? -(1 - enterT) * 32 * s : 0, 1);
    }

    // 아직 사진이 없는 단계면 세련된 How-To 업로드 가이드 표시
    if (!drewAny) {
      ctx.save();
      ctx.fillStyle = isDarkBg ? 'rgba(255,255,255,0.06)' : 'rgba(255,253,249,0.68)';
      ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.22)' : 'rgba(120,104,88,0.28)';
      ctx.lineWidth = 1.6 * s;
      ctx.setLineDash([8 * s, 6 * s]);
      ctx.beginPath(); ctx.roundRect(stageRect.x + 24 * s, stageRect.y + 18 * s, stageRect.w - 48 * s, stageRect.h - 36 * s, 20 * s); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = accent;
      ctx.font = `900 ${Math.round(16 * s)}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(`${curSt.stage} · ${curSt.title}`, W / 2, stageRect.y + stageRect.h / 2 - 14 * s);
      ctx.fillStyle = isDarkBg ? 'rgba(255,255,255,0.7)' : '#57534E';
      ctx.font = `600 ${Math.round(13.5 * s)}px Pretendard, sans-serif`;
      ctx.fillText('클릭하거나 상단 [단계 사진 올리기]로 사진을 넣으면 Smart 배경제거됩니다', W / 2, stageRect.y + stageRect.h / 2 + 18 * s);
      ctx.restore();
    }

    // 4) 사진 위 인터랙티브 콜아웃 핀 렌더링
    if (showPins && curSt.pins?.length > 0 && (!isSim || prog > 0.25)) {
      curSt.pins.forEach((pin, pi) => {
        const px = stageRect.x + pin.rx * stageRect.w;
        const py = stageRect.y + pin.ry * stageRect.h;
        ctx.save();
        ctx.fillStyle = accent;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2 * s;
        ctx.beginPath(); ctx.arc(px, py, 12 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 ${Math.round(11 * s)}px ui-monospace, monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(pi + 1), px, py + 0.5);
        if (pin.label) {
          ctx.font = `800 ${Math.round(11.5 * s)}px Pretendard, sans-serif`;
          const tw = ctx.measureText(pin.label).width + 18 * s;
          ctx.fillStyle = 'rgba(15,23,42,0.88)';
          ctx.beginPath(); ctx.roundRect(px + 16 * s, py - 13 * s, tw, 26 * s, 8 * s); ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'left';
          ctx.fillText(pin.label, px + 25 * s, py + 0.5);
        }
        ctx.restore();
      });
    }

    // 5) 하단 구조화 How-To 레시피 카드 (단계명 · 핵심 팁 · 주의사항 · 과정 진행 바)
    const cardX = 24 * s;
    const cardY = H - footerH;
    const cardW = W - 48 * s;
    const cardH = footerH - 16 * s;

    ctx.save();
    ctx.fillStyle = isDarkBg ? 'rgba(18,20,26,0.92)' : 'rgba(255,253,249,0.94)';
    ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.14)' : 'rgba(28,25,23,0.10)';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.roundRect(cardX, cardY, cardW, cardH, 18 * s); ctx.fill(); ctx.stroke();

    // 상단 스텝 진행 도트 스트립
    const dotY = cardY + 18 * s;
    const barW = cardW - 36 * s;
    ctx.fillStyle = isDarkBg ? 'rgba(255,255,255,0.12)' : '#E5E0D6';
    ctx.beginPath(); ctx.roundRect(cardX + 18 * s, dotY, barW, 5 * s, 3 * s); ctx.fill();
    ctx.fillStyle = accent;
    const progFrac = (stepIdx + (isSim ? prog : 1)) / Math.max(1, steps.length);
    ctx.beginPath(); ctx.roundRect(cardX + 18 * s, dotY, Math.max(10 * s, barW * progFrac), 5 * s, 3 * s); ctx.fill();

    ctx.fillStyle = accent;
    ctx.font = `900 ${Math.round((isVert ? 15 : 13) * s)}px Pretendard, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`${curSt.stage} · ${curSt.title}  (${curSt.duration} · ${curSt.badge})`, cardX + 18 * s, cardY + (isVert ? 54 : 46) * s);

    ctx.fillStyle = ink;
    ctx.font = `600 ${Math.round((isVert ? 15 : 13) * s)}px Pretendard, sans-serif`;
    ctx.fillText((curSt.tip || '').slice(0, isVert ? 42 : 66), cardX + 18 * s, cardY + (isVert ? 86 : 72) * s);

    if (curSt.warn) {
      ctx.fillStyle = '#D97706';
      ctx.font = `700 ${Math.round((isVert ? 13 : 11.5) * s)}px Pretendard, sans-serif`;
      ctx.fillText(`⚠ ${curSt.warn.slice(0, isVert ? 44 : 70)}`, cardX + 18 * s, cardY + (isVert ? 114 : 96) * s);
    }

    ctx.fillStyle = isDarkBg ? '#94A3B8' : '#78716C';
    ctx.font = `700 ${Math.round(11.5 * s)}px ui-monospace, monospace`;
    ctx.fillText(`${studioName} · ${formulaCalc.summaryLine}`, cardX + 18 * s, cardY + cardH - 14 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.fillText(brandHandle, cardX + cardW - 18 * s, cardY + cardH - 14 * s);
    ctx.restore();

    ctx.restore();
  }, [activeSimInfo, safeIdx, steps, studioBackdropId, customBgBlur, recipeMeta, docTitle, simStyle, showPins, studioName, formulaCalc.summaryLine, brandHandle]);

  useEffect(() => {
    renderHowToFrame(canvasRef.current, boxPx.w, boxPx.h, { isSim: canvasMode === 'simulate' });
  }, [renderHowToFrame, boxPx, canvasMode]);

  useEffect(() => {
    if (rightTab === 'video' && !recording) {
      const isVert = exportAspect === '9:16';
      renderHowToFrame(videoCanvasRef.current, isVert ? 360 : 480, isVert ? 640 : 270, { offscreen: true, isSim: true });
    }
  }, [rightTab, recording, exportAspect, renderHowToFrame]);

  // 16:9 PT / 9:16 릴스 영상 저장
  const handleExportVideo = async (aspectMode) => {
    if (typeof MediaRecorder === 'undefined') return notify('이 브라우저는 영상 녹화를 지원하지 않습니다.');
    setPtPlaying(false);
    setExportAspect(aspectMode);
    setRecording(true);
    setRecordPct(0);

    const isVert = aspectMode === '9:16';
    const W = isVert ? 720 : 1280;
    const H = isVert ? 1280 : 720;
    const recC = document.createElement('canvas');
    recC.width = W; recC.height = H;
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : 'video/mp4';
    const rec = new MediaRecorder(recC.captureStream(30), { mimeType: mime, videoBitsPerSecond: 6000000 });
    const chunks = [];
    rec.ondataavailable = (ev) => { if (ev.data?.size > 0) chunks.push(ev.data); };
    const done = new Promise((resolve) => {
      rec.onstop = () => {
        const url = URL.createObjectURL(new Blob(chunks, { type: mime }));
        const a = document.createElement('a');
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        a.href = url;
        a.download = `${docTitle.replace(/\s+/g, '_')}_HowTo_${isVert ? '9x16_릴스' : '16x9_PT'}.${ext}`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        resolve();
      };
    });

    rec.start();
    const fps = 30;
    const playSec = simTimeline.totalSec / Math.max(0.25, ptSpeed);
    const totalF = Math.max(30, Math.ceil(playSec * fps));
    let f = 0;
    await new Promise((resolve) => {
      const next = () => {
        const t = Math.min(simTimeline.totalSec, (f / fps) * ptSpeed);
        let sIdx = 0, sProg = 1;
        for (let i = 0; i < simTimeline.items.length; i++) {
          const it = simTimeline.items[i];
          if (t < it.endSec || i === simTimeline.items.length - 1) {
            sIdx = i;
            sProg = Math.max(0, Math.min(1, (t - it.startSec) / it.dur));
            break;
          }
        }
        renderHowToFrame(recC, W, H, { offscreen: true, isSim: true, stepIdx: sIdx, prog: sProg });
        f++;
        setRecordPct(Math.min(100, Math.round((f / totalF) * 100)));
        if (f <= totalF) setTimeout(next, 33);
        else resolve();
      };
      next();
    });
    rec.stop();
    await done;
    setRecording(false);
    notify(`🎬 ${recipeMeta.label} How-To 영상 (${isVert ? '9:16 릴스' : '16:9 PT'}) 저장 완료!`);
  };

  // A4 수업용 How-To 레시피 카드 & 배합표 인쇄/PDF
  const handlePrintRecipeSheet = () => {
    const stepCardsHtml = steps.map((st, idx) => {
      const tc = document.createElement('canvas');
      renderHowToFrame(tc, 460, 320, { offscreen: true, isSim: false, stepIdx: idx, prog: 1 });
      return `
        <div class="card">
          <div class="card-hd"><span class="tag">${st.stage}</span><b>${st.title}</b><span class="dur">${st.duration}</span></div>
          <div class="card-img"><img src="${tc.toDataURL('image/png')}" /></div>
          <div class="tip">${st.tip}</div>
          ${st.warn ? `<div class="warn">⚠ ${st.warn}</div>` : ''}
        </div>`;
    }).join('');

    const formulaRowsHtml = formulaCalc.rows.map((r) => `<tr><td>${r.label}</td><td style="text-align:right;font-family:monospace;font-weight:800;">${r.single}</td><td style="text-align:right;font-family:monospace;font-weight:800;color:${recipeMeta.accent};">${r.total}</td></tr>`).join('');

    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${docTitle} — How-To 수업 레시피</title>
      <style>
        @page { size: A4 portrait; margin: 0; }
        body { margin:0; font-family:'Pretendard','Malgun Gothic',sans-serif; background:#f1f5f9; color:#0f172a; }
        .bar { padding:10px 16px; background:#0f172a; color:#fff; display:flex; justify-content:space-between; align-items:center; }
        .bar button { padding:8px 16px; border:0; border-radius:8px; background:#14b8a6; color:#0f172a; font-weight:900; cursor:pointer; }
        .sheet { width:210mm; min-height:297mm; margin:10px auto; padding:11mm; background:#fff; box-sizing:border-box; }
        .hd { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:2px solid ${recipeMeta.accent}; padding-bottom:5px; margin-bottom:5mm; }
        table { width:100%; border-collapse:collapse; margin-bottom:6mm; font-size:10.5px; }
        th, td { border:1px solid #e2e8f0; padding:5px 8px; }
        th { background:#f8fafc; text-align:left; }
        .grid { display:grid; grid-template-columns:repeat(2, 1fr); gap:4.5mm; }
        .card { border:1px solid #e2e8f0; border-radius:10px; padding:7px; break-inside:avoid; }
        .card-hd { display:flex; align-items:center; gap:5px; font-size:10.5px; margin-bottom:4px; }
        .tag { background:${recipeMeta.accent}; color:#fff; padding:1px 6px; border-radius:99px; font-family:monospace; font-size:9.5px; font-weight:900; }
        .dur { margin-left:auto; color:#64748b; font-size:9.5px; }
        .card-img { height:42mm; border-radius:8px; overflow:hidden; background:#faf8f4; display:flex; align-items:center; justify-content:center; }
        .card-img img { width:100%; height:100%; object-fit:cover; }
        .tip { margin-top:4px; font-size:9.8px; color:#334155; line-height:1.4; }
        .warn { margin-top:2px; font-size:9.2px; color:#b45309; font-weight:700; }
        @media print { body{background:#fff;} .bar{display:none;} .sheet{margin:0;} }
      </style></head><body>
      <div class="bar"><span style="font-size:12px;font-weight:700;">${recipeMeta.label} 수업용 How-To 레시피 유인물</span><button onclick="window.print()">A4 인쇄 / PDF 저장</button></div>
      <div class="sheet">
        <div class="hd">
          <div><div style="font-size:9.5px;color:${recipeMeta.accent};font-weight:900;">${recipeMeta.badge} · HOW-TO GUIDE</div><div style="font-size:17px;font-weight:900;">${docTitle}</div></div>
          <div style="font-size:10.5px;color:#475569;">${studioName} · ${brandHandle}</div>
        </div>
        <table><thead><tr><th>정밀 배합 항목 (몰드 {${moldVolMl}ml})</th><th style="text-align:right;">1개 기준</th><th style="text-align:right;">${studentCount}명 합계</th></tr></thead><tbody>${formulaRowsHtml}</tbody></table>
        <div class="grid">${stepCardsHtml}</div>
      </div></body></html>`);
    win.document.close();
  };

  const updateActiveStep = (patch) => {
    setSteps((prev) => prev.map((st, i) => (i === safeIdx ? { ...st, ...patch } : st)));
  };

  const moveStep = (idx, dir) => {
    const nxt = idx + dir;
    if (nxt < 0 || nxt >= steps.length) return;
    setSteps((prev) => {
      const arr = [...prev];
      const [it] = arr.splice(idx, 1);
      arr.splice(nxt, 0, it);
      return arr.map((x, k) => ({ ...x, stage: `STEP ${String(k + 1).padStart(2, '0')}` }));
    });
    setSelectedStepIdx(nxt);
  };

  const ui = {
    bg: isDark ? 'bg-[#111419] text-[#F2EFEA]' : 'bg-[#F3F1EC] text-[#1C2120]',
    card: isDark ? 'bg-[#181C23] border-white/10' : 'bg-white border-[#E2DDD4]',
    sub: isDark ? 'bg-[#12161C] border-white/10' : 'bg-[#FAF9F5] border-[#E5E0D6]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F2EFEA]' : 'bg-white hover:bg-[#F3F1EC] border-[#DDD8CE] text-[#1C2120]',
    act: craftType === 'jesmonite' ? 'bg-[#0F766E] text-white border-[#0F766E]' : 'bg-[#C47B6A] text-white border-[#C47B6A]',
    muted: isDark ? 'text-slate-400' : 'text-stone-500'
  };

  const leftCollapsed = leftW <= 56;
  const rightCollapsed = rightW <= 56;

  return (
    <div ref={rootRef} className={`h-full w-full flex flex-col overflow-hidden relative ${ui.bg}`}>
      <input ref={stepPhotoInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) handleUploadStepPhoto(f, safeIdx); }} />
      <input ref={batchPhotoInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files?.length) handleBatchUploadPhotos(e.target.files); e.target.value = ''; }} />
      <input ref={customBgInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const r = new FileReader(); r.onload = () => { setCustomBgUrl(String(r.result || '')); notify('🖼️ 커스텀 배경 사진이 적용되었습니다.'); }; r.readAsDataURL(f); }} />

      {/* 상단 1행 헤더 */}
      <div className={`shrink-0 px-2.5 sm:px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 z-20 ${ui.card}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className={`flex items-center p-0.5 rounded-xl border ${ui.sub}`}>
            <button type="button" onClick={() => switchCraftType('jesmonite')} className={`h-7 px-2.5 rounded-lg text-[11px] font-black cursor-pointer ${craftType === 'jesmonite' ? 'bg-[#0F766E] text-white' : ui.muted}`}>제스모나이트</button>
            <button type="button" onClick={() => switchCraftType('foaming_ceramic')} className={`h-7 px-2.5 rounded-lg text-[11px] font-black cursor-pointer ${craftType === 'foaming_ceramic' ? 'bg-[#C47B6A] text-white' : ui.muted}`}>발포세라믹</button>
          </div>
          <button type="button" onClick={() => batchPhotoInputRef.current?.click()} className="h-8 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shadow-sm" title="제작 과정 사진 여러 장을 한 번에 올려 Smart 배경제거 & 시퀀스 자동 배치">
            <Wand2 className="w-3.5 h-3.5" /> 과정 사진 일괄 Smart 누끼
          </button>
          <button type="button" onClick={() => stepPhotoInputRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
            <ImagePlus className="w-3.5 h-3.5 text-[#0F766E]" /> 이 단계 사진
          </button>
          <button type="button" onClick={() => customBgInputRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${customBgUrl ? ui.act : ui.btn}`}>
            <Upload className="w-3.5 h-3.5" /> {customBgUrl ? '배경 변경' : '배경 사진'}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {isDesktop && (
            <>
              <button type="button" onClick={() => setLayoutBarOpen((v) => !v)} className={`h-8 px-2 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${layoutBarOpen ? ui.act : ui.btn}`}><SlidersHorizontal className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setLeftW((w) => (w <= 56 ? 262 : 44))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!leftCollapsed ? ui.act : ui.btn}`}><PanelLeft className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setRightW((w) => (w <= 56 ? 304 : 44))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!rightCollapsed ? ui.act : ui.btn}`}><PanelRight className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { const m = leftCollapsed && rightCollapsed; setLeftW(m ? 262 : 44); setRightW(m ? 304 : 44); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${leftCollapsed && rightCollapsed ? 'bg-slate-900 text-white' : ui.btn}`}><Maximize2 className="w-3.5 h-3.5" /></button>
            </>
          )}
          <button type="button" onClick={handlePrintRecipeSheet} className={`h-8 px-2.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.act}`}>
            <Printer className="w-3.5 h-3.5" /> How-To 레시피
          </button>
          {typeof onClose === 'function' && (
            <button type="button" onClick={onClose} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><X className="w-4 h-4" /></button>
          )}
        </div>
      </div>

      {isDesktop && layoutBarOpen && (
        <div className={`shrink-0 px-4 py-2 border-b flex items-center justify-between gap-4 text-[11px] ${ui.sub}`}>
          <div className="flex items-center gap-5">
            <label className="inline-flex items-center gap-2 font-bold"><span>좌측 단계 폭</span><input type="range" min={44} max={400} value={leftW} onChange={(e) => setLeftW(Number(e.target.value))} className="w-32 accent-[#0F766E]" /><span className="font-mono w-10">{leftCollapsed ? '접힘' : `${leftW}px`}</span></label>
            <label className="inline-flex items-center gap-2 font-bold"><span>우측 배합·영상 폭</span><input type="range" min={44} max={440} value={rightW} onChange={(e) => setRightW(Number(e.target.value))} className="w-32 accent-[#0F766E]" /><span className="font-mono w-10">{rightCollapsed ? '접힘' : `${rightW}px`}</span></label>
          </div>
          <button type="button" onClick={() => setLayoutBarOpen(false)} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* 3단 능동형 워크벤치 */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* [좌측] How-To 단계별 스토리보드 */}
        {isDesktop && (
          <>
            <aside style={{ width: `${leftW}px` }} className={`shrink-0 border-r flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}>
              {leftCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  <button type="button" onClick={() => setLeftW(262)} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><Layers className="w-4 h-4 text-[#0F766E]" /></button>
                  <span className="font-mono text-[10px] font-black">{steps.length}</span>
                </div>
              ) : (
                <>
                  <div className={`shrink-0 px-2.5 py-2 border-b flex items-center justify-between ${ui.sub}`}>
                    <span className="text-[11px] font-black inline-flex items-center gap-1"><Layers className="w-3.5 h-3.5 text-[#0F766E]" /> How-To 공정 ({steps.length})</span>
                    <button
                      type="button"
                      onClick={() => {
                        const n = steps.length + 1;
                        setSteps((p) => [...p, { id: `st_${Date.now()}`, stage: `STEP ${String(n).padStart(2, '0')}`, title: `추가 공정 ${n}`, duration: '5분', badge: '포인트', tip: '제작 팁을 입력하세요.', warn: '', rawSrc: '', cutoutSrc: '', useCutout: true, scale: 1, offsetX: 0, offsetY: 0, pins: [] }]);
                        setSelectedStepIdx(steps.length);
                      }}
                      className={`h-6 px-2 rounded-md border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${ui.btn}`}
                    >
                      <Plus className="w-3 h-3" /> 단계
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                    {steps.map((st, idx) => {
                      const isSel = idx === safeIdx;
                      const thumb = st.useCutout && st.cutoutSrc ? st.cutoutSrc : st.rawSrc;
                      return (
                        <div key={st.id} onClick={() => setSelectedStepIdx(idx)} className={`p-2 rounded-xl border cursor-pointer transition-all space-y-1.5 ${isSel ? 'border-[#0F766E] bg-[#0F766E]/10' : ui.sub}`}>
                          <div className="flex items-center gap-2">
                            {thumb ? (
                              <img src={thumb} alt={st.title} className="w-10 h-10 rounded-lg object-contain bg-stone-200/70 border border-black/10 shrink-0" />
                            ) : (
                              <div className="w-10 h-10 rounded-lg border border-dashed border-stone-400 flex items-center justify-center shrink-0 text-stone-400"><ImagePlus className="w-4 h-4" /></div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[9.5px] font-black text-[#0F766E]">{st.stage}</span>
                                <span className={`text-[9.5px] font-mono ${ui.muted}`}>{st.duration}</span>
                              </div>
                              <div className="text-[11px] font-extrabold truncate">{st.title}</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-0.5">
                            <div className="flex items-center gap-0.5">
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveStep(idx, -1); }} disabled={idx === 0} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveStep(idx, 1); }} disabled={idx === steps.length - 1} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                            </div>
                            <button type="button" disabled={steps.length <= 1} onClick={(e) => { e.stopPropagation(); setSteps((p) => p.filter((_, i) => i !== idx)); }} className="p-1 rounded hover:bg-rose-500/15 text-rose-500 disabled:opacity-30 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 선택 단계 How-To 설명 · 주의사항 · Smart 누끼 조절 */}
                  {activeStep && (
                    <div className={`shrink-0 p-2.5 border-t space-y-1.5 text-[10.5px] ${ui.sub}`}>
                      <div className="font-black text-[#0F766E] flex items-center justify-between">
                        <span>{activeStep.stage} How-To 편집</span>
                        {activeStep.rawSrc && (
                          <button type="button" onClick={() => handleReRunCutout(safeIdx)} className="text-[9.5px] underline cursor-pointer">누끼 재분석</button>
                        )}
                      </div>
                      <input type="text" value={activeStep.title} onChange={(e) => updateActiveStep({ title: e.target.value })} className={`w-full h-7 px-2 rounded-lg border font-bold outline-none ${ui.card}`} placeholder="단계 제목" />
                      <div className="grid grid-cols-2 gap-1.5">
                        <input type="text" value={activeStep.duration} onChange={(e) => updateActiveStep({ duration: e.target.value })} className={`h-7 px-2 rounded-lg border outline-none ${ui.card}`} placeholder="소요시간" />
                        <input type="text" value={activeStep.badge} onChange={(e) => updateActiveStep({ badge: e.target.value })} className={`h-7 px-2 rounded-lg border outline-none ${ui.card}`} placeholder="핵심 수치" />
                      </div>
                      <textarea rows={2} value={activeStep.tip} onChange={(e) => updateActiveStep({ tip: e.target.value })} className={`w-full p-1.5 rounded-lg border text-[10px] outline-none resize-none ${ui.card}`} placeholder="How-To 핵심 설명" />
                      <input type="text" value={activeStep.warn || ''} onChange={(e) => updateActiveStep({ warn: e.target.value })} className={`w-full h-7 px-2 rounded-lg border text-[10px] text-amber-700 dark:text-amber-300 outline-none ${ui.card}`} placeholder="실패 방지 주의사항" />
                      {activeStep.rawSrc && (
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <label className="inline-flex items-center gap-1 font-bold cursor-pointer"><input type="checkbox" checked={activeStep.useCutout} onChange={(e) => updateActiveStep({ useCutout: e.target.checked })} className="accent-[#0F766E]" /> Smart 누끼</label>
                          <label className="inline-flex items-center gap-1 font-mono text-[9.5px]">민감도 <input type="range" min={16} max={75} value={cutoutTol} onChange={(e) => setCutoutTol(Number(e.target.value))} onMouseUp={() => handleReRunCutout(safeIdx)} className="w-16 accent-[#0F766E]" /></label>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </aside>
            <div role="separator" onDoubleClick={() => setLeftW((w) => (w <= 56 ? 262 : 44))} onPointerDown={(e) => { e.preventDefault(); resizeDragRef.current = { side: 'left', sx: e.clientX, sw: leftW }; document.body.style.cursor = 'col-resize'; }} className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#0F766E]/25 z-10">
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#0F766E]" />
            </div>
          </>
        )}

        {/* [중앙] Smart 배경제거 스테이지 & How-To 결합 시뮬레이션 */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden p-2 gap-1.5">
          <div className={`shrink-0 px-2 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-1.5 text-[11px] ${ui.card}`}>
            <div className={`flex items-center p-0.5 rounded-lg border ${ui.sub}`}>
              <button type="button" onClick={() => { setCanvasMode('edit'); setPtPlaying(false); }} className={`h-7 px-2.5 rounded-md font-extrabold inline-flex items-center gap-1 cursor-pointer ${canvasMode === 'edit' ? ui.act : ui.muted}`}><Move className="w-3.5 h-3.5" /> 편집</button>
              <button type="button" onClick={() => { setCanvasMode('simulate'); setSimTimeClamped(0); setPtPlaying(true); }} className={`h-7 px-2.5 rounded-md font-extrabold inline-flex items-center gap-1 cursor-pointer ${canvasMode === 'simulate' ? 'bg-amber-600 text-white' : ui.muted}`}><Play className="w-3.5 h-3.5" /> How-To 시뮬</button>
            </div>

            {canvasMode === 'edit' && (
              <div className="flex items-center gap-1 flex-wrap">
                <button type="button" onClick={() => setEditTool('move')} className={`h-7 px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${editTool === 'move' ? ui.act : ui.btn}`}><Move className="w-3.5 h-3.5" /> 제품 이동</button>
                <button type="button" onClick={() => setEditTool('pin')} className={`h-7 px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${editTool === 'pin' ? 'bg-amber-600 text-white border-amber-500' : ui.btn}`} title="사진 위 원하는 부위를 클릭해 How-To 설명 핀을 찍습니다"><PenTool className="w-3.5 h-3.5" /> + 설명 핀</button>
                <button type="button" onClick={() => setShowPins((v) => !v)} className={`h-7 px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${showPins ? ui.btn : 'opacity-50'}`}>{showPins ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />} 핀</button>
                {activeStep?.pins?.length > 0 && (
                  <button type="button" onClick={() => updateActiveStep({ pins: [] })} className="h-7 px-2 rounded-lg border text-rose-500 text-[10px] font-bold cursor-pointer">핀 비우기</button>
                )}
              </div>
            )}

            <div className="flex items-center gap-1">
              <select value={customBgUrl ? '__custom__' : studioBackdropId} onChange={(e) => { if (e.target.value === '__custom__') customBgInputRef.current?.click(); else { setCustomBgUrl(''); setStudioBackdropId(e.target.value); } }} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold outline-none cursor-pointer ${ui.sub}`}>
                {STUDIO_BACKDROPS.map((b) => <option key={b.id} value={b.id}>배경: {b.label}</option>)}
                <option value="__custom__">배경: 내 사진 올리기...</option>
              </select>
            </div>
          </div>

          <div
            ref={canvasBoxRef}
            onWheel={(e) => {
              if (!activeStep?.rawSrc) return;
              e.preventDefault();
              updateActiveStep({ scale: Math.max(0.4, Math.min(2.4, Number(((activeStep.scale || 1) * (e.deltaY < 0 ? 1.08 : 0.92)).toFixed(2)))) });
            }}
            className="flex-1 min-h-[260px] w-full rounded-2xl border border-black/10 relative overflow-hidden"
          >
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                if (canvasMode !== 'edit') return;
                if (!activeStep?.rawSrc) { stepPhotoInputRef.current?.click(); return; }
                const r = e.currentTarget.getBoundingClientRect();
                if (editTool === 'pin') {
                  const s = Math.min(boxPx.w, boxPx.h) / 720;
                  const headerH = 66 * s;
                  const footerH = 148 * s;
                  const sx = 28 * s, sy = headerH + 14 * s, sw = boxPx.w - 56 * s, sh = Math.max(160 * s, boxPx.h - headerH - footerH - 28 * s);
                  const rx = Math.max(0.05, Math.min(0.95, (e.clientX - r.left - sx) / Math.max(1, sw)));
                  const ry = Math.max(0.05, Math.min(0.95, (e.clientY - r.top - sy) / Math.max(1, sh)));
                  const label = window.prompt('이 지점의 How-To 포인트를 입력하세요 (예: 기포 제거, 테라조 결):', '');
                  if (label === null) return;
                  updateActiveStep({ pins: [...(activeStep.pins || []), { id: `p_${Date.now()}`, rx, ry, label: label.trim() }] });
                  return;
                }
                try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
                dragRef.current = { sx: e.clientX, sy: e.clientY, ox: activeStep.offsetX || 0, oy: activeStep.offsetY || 0 };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current) return;
                const d = dragRef.current;
                updateActiveStep({ offsetX: Math.round(d.ox + (e.clientX - d.sx)), offsetY: Math.round(d.oy + (e.clientY - d.sy)) });
              }}
              onPointerUp={() => { dragRef.current = null; }}
              onPointerCancel={() => { dragRef.current = null; }}
              style={{ width: `${boxPx.w}px`, height: `${boxPx.h}px` }}
              className={`block touch-none ${!activeStep?.rawSrc ? 'cursor-pointer' : editTool === 'pin' ? 'cursor-crosshair' : 'cursor-move'}`}
            />

            {canvasMode === 'simulate' && (
              <div className={`absolute top-2.5 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded-full border shadow-xl backdrop-blur-md flex items-center gap-2 text-[11px] ${ui.card}`}>
                <button type="button" onClick={() => { if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) setSimTimeClamped(0); setPtPlaying((v) => !v); }} className="h-7 px-3 rounded-full bg-[#0F766E] text-white font-black inline-flex items-center gap-1 cursor-pointer">
                  {ptPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />} {ptPlaying ? '정지' : '재생'}
                </button>
                <button type="button" onClick={() => { setPtPlaying(false); const p = Math.max(0, activeSimInfo.idx - 1); setSimTimeClamped(simTimeline.items[p]?.startSec || 0); }} className="p-1 rounded-full hover:bg-black/10 cursor-pointer"><SkipBack className="w-3.5 h-3.5" /></button>
                <input type="range" min={0} max={1000} value={Math.round((simTimeSec / Math.max(0.1, simTimeline.totalSec)) * 1000)} onChange={(e) => { setPtPlaying(false); setSimTimeClamped((Number(e.target.value) / 1000) * simTimeline.totalSec); }} className="w-28 accent-[#0F766E]" />
                <button type="button" onClick={() => { setPtPlaying(false); const n = Math.min(steps.length - 1, activeSimInfo.idx + 1); setSimTimeClamped(simTimeline.items[n]?.startSec || 0); }} className="p-1 rounded-full hover:bg-black/10 cursor-pointer"><SkipForward className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setPtSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))} className={`h-6 px-2 rounded-full border font-mono text-[10px] font-black cursor-pointer ${ui.btn}`}>{ptSpeed}x</button>
              </div>
            )}

            {activeStep?.rawSrc && canvasMode === 'edit' && (
              <div className={`absolute bottom-2.5 right-2.5 inline-flex items-center gap-0.5 p-1 rounded-xl border shadow-lg backdrop-blur-md ${ui.card}`}>
                <button type="button" onClick={() => updateActiveStep({ scale: Math.max(0.4, Number(((activeStep.scale || 1) - 0.1).toFixed(2))) })} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><ZoomOut className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => updateActiveStep({ scale: 1, offsetX: 0, offsetY: 0 })} className="h-7 px-1.5 rounded-lg hover:bg-black/10 font-mono text-[10px] font-black cursor-pointer">{Math.round((activeStep.scale || 1) * 100)}%</button>
                <button type="button" onClick={() => updateActiveStep({ scale: Math.min(2.4, Number(((activeStep.scale || 1) + 0.1).toFixed(2))) })} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><ZoomIn className="w-3.5 h-3.5" /></button>
              </div>
            )}
          </div>

          {/* 하단 컴팩트 옵션 */}
          <div className={`shrink-0 px-3 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[10.5px] ${ui.card}`}>
            <div className="flex items-center gap-3 flex-wrap">
              <label className="inline-flex items-center gap-1.5 font-mono">경계 페더링 <input type="range" min={0} max={3} value={cutoutFeather} onChange={(e) => setCutoutFeather(Number(e.target.value))} onMouseUp={() => { if (activeStep?.rawSrc) handleReRunCutout(safeIdx); }} className="w-16 accent-[#0F766E]" /> {cutoutFeather}px</label>
              {customBgUrl && (
                <label className="inline-flex items-center gap-1.5 font-mono">배경 블러 <input type="range" min={0} max={20} value={customBgBlur} onChange={(e) => setCustomBgBlur(Number(e.target.value))} className="w-16 accent-[#0F766E]" /> {customBgBlur}px</label>
              )}
              <button type="button" onClick={() => setSimStyle((m) => (m === 'morph_stack' ? 'split_howto' : 'morph_stack'))} className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer ${ui.btn}`}>전환: {simStyle === 'morph_stack' ? '합체 모핑' : '깔끔 슬라이드'}</button>
            </div>
            <span className={`font-mono text-[10px] ${ui.muted}`}>{formulaCalc.summaryLine}</span>
          </div>
        </main>

        {/* [우측] 배합 계산기 · A4 레시피 · PT/릴스 영상화 */}
        {isDesktop && (
          <>
            <div role="separator" onDoubleClick={() => setRightW((w) => (w <= 56 ? 304 : 44))} onPointerDown={(e) => { e.preventDefault(); resizeDragRef.current = { side: 'right', sx: e.clientX, sw: rightW }; document.body.style.cursor = 'col-resize'; }} className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#0F766E]/25 z-10">
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#0F766E]" />
            </div>
            <aside style={{ width: `${rightW}px` }} className={`shrink-0 border-l flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}>
              {rightCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  {[
                    { id: 'formula', ic: Calculator, l: '배합·원가' },
                    { id: 'handout', ic: Printer, l: '레시피 유인물' },
                    { id: 'video', ic: Film, l: 'PT·릴스' }
                  ].map((tb) => {
                    const IC = tb.ic;
                    return <button key={tb.id} type="button" title={tb.l} onClick={() => { setRightTab(tb.id); setRightW(304); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${rightTab === tb.id ? ui.act : ui.btn}`}><IC className="w-4 h-4" /></button>;
                  })}
                </div>
              ) : (
                <>
                  <div className={`p-1.5 border-b grid grid-cols-3 gap-1 ${ui.sub}`}>
                    {[
                      { id: 'formula', label: '배합·원가', ic: Calculator },
                      { id: 'handout', label: 'A4 레시피', ic: Printer },
                      { id: 'video', label: 'PT·릴스', ic: Film }
                    ].map((tb) => {
                      const IC = tb.ic;
                      return (
                        <button key={tb.id} type="button" onClick={() => { setRightTab(tb.id); if (tb.id === 'video') { setSimTimeClamped(0); setPtPlaying(true); } }} className={`h-8 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${rightTab === tb.id ? ui.act : ui.muted}`}>
                          <IC className="w-3.5 h-3.5" /> {tb.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {rightTab === 'formula' && (
                      <>
                        <div className="p-3.5 rounded-2xl text-white space-y-1" style={{ backgroundColor: recipeMeta.accent }}>
                          <div className="text-[10.5px] opacity-90">{recipeMeta.label} 정밀 배합 ({studentCount}명)</div>
                          <div className="flex items-baseline justify-between">
                            <span className="text-[22px] font-mono font-black">1개 {formulaCalc.unitCost.toLocaleString()}원</span>
                            <span className="text-[12px] font-mono font-bold">총 {formulaCalc.batchCost.toLocaleString()}원</span>
                          </div>
                          <div className="text-[10px] font-mono opacity-90">{formulaCalc.summaryLine}</div>
                        </div>

                        <div className="space-y-1">
                          {formulaCalc.rows.map((r) => (
                            <div key={r.label} className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between text-[11px] ${ui.sub}`}>
                              <span className="font-bold">{r.label}</span>
                              <span className="font-mono font-black text-[#0F766E]">{r.single} {studentCount > 1 ? `(${r.total})` : ''}</span>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <label className="space-y-1"><span className="font-bold">몰드 용량 (ml)</span><input type="number" min={20} max={2000} step={10} value={moldVolMl} onChange={(e) => setMoldVolMl(Math.max(20, Number(e.target.value)))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">수업 인원 / 개수</span><input type="number" min={1} max={200} value={studentCount} onChange={(e) => setStudentCount(Math.max(1, Number(e.target.value)))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                          {craftType === 'jesmonite' ? (
                            <>
                              <label className="space-y-1"><span className="font-bold">테라조 칩 (%)</span><input type="number" min={0} max={50} value={terrazzoRatioPct} onChange={(e) => setTerrazzoRatioPct(Number(e.target.value))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                              <label className="space-y-1"><span className="font-bold">피그먼트 (≤2%)</span><input type="number" min={0} max={2} step={0.1} value={pigmentPct} onChange={(e) => setPigmentPct(Math.min(2, Number(e.target.value)))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                            </>
                          ) : (
                            <label className="col-span-2 space-y-1"><span className="font-bold">발포 팽창률 (%)</span><input type="number" min={5} max={50} value={foamExpandPct} onChange={(e) => setFoamExpandPct(Number(e.target.value))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const txt = `[${docTitle} — ${recipeMeta.label} 배합표]\n• 몰드 ${moldVolMl}ml × ${studentCount}개\n` + formulaCalc.rows.map((r) => `• ${r.label}: ${r.single} (총 ${r.total})`).join('\n');
                            navigator.clipboard?.writeText?.(txt);
                            setCopiedFormula(true);
                            setTimeout(() => setCopiedFormula(false), 1800);
                            notify('배합표가 복사되었습니다.');
                          }}
                          className="w-full h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedFormula ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          {copiedFormula ? '복사 완료!' : '정밀 배합·발주표 복사'}
                        </button>
                      </>
                    )}

                    {rightTab === 'handout' && (
                      <>
                        <label className="block space-y-1 text-[11px]"><span className="font-bold">클래스 작품명</span><input type="text" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border font-bold ${ui.sub}`} /></label>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <label className="space-y-1"><span className="font-bold">공방명</span><input type="text" value={studioName} onChange={(e) => setStudioName(e.target.value)} className={`w-full h-8 px-2 rounded-xl border ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">워터마크</span><input type="text" value={brandHandle} onChange={(e) => setBrandHandle(e.target.value)} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                        </div>
                        <button type="button" onClick={handlePrintRecipeSheet} className={`w-full h-10 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.act}`}>
                          <Printer className="w-4 h-4" /> A4 How-To 레시피 · 배합표 인쇄
                        </button>
                      </>
                    )}

                    {rightTab === 'video' && (
                      <>
                        <div className="rounded-xl border border-black/15 bg-[#12161C] p-2 flex items-center justify-center">
                          <canvas ref={videoCanvasRef} className={`rounded-lg ${exportAspect === '9:16' ? 'h-[260px] w-auto aspect-[9/16]' : 'w-full aspect-[16/9]'}`} />
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <button type="button" disabled={recording} onClick={() => { if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) setSimTimeClamped(0); setPtPlaying((v) => !v); }} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.act}`}>
                            {ptPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />} {ptPlaying ? '정지' : '재생'}
                          </button>
                          <button type="button" onClick={() => setPtLoopAll((v) => !v)} className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ptLoopAll ? ui.act : ui.btn}`}><Repeat className="w-3.5 h-3.5" /> 반복</button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button type="button" disabled={recording} onClick={() => handleExportVideo('16:9')} className="h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40">
                            <Video className="w-3.5 h-3.5" /> {recording && exportAspect === '16:9' ? `${recordPct}%` : '16:9 PT 저장'}
                          </button>
                          <button type="button" disabled={recording} onClick={() => handleExportVideo('9:16')} className="h-9 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40">
                            <Film className="w-3.5 h-3.5" /> {recording && exportAspect === '9:16' ? `${recordPct}%` : '9:16 릴스 저장'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </aside>
          </>
        )}
      </div>

      {/* 모바일/태블릿 하단 바 */}
      {!isDesktop && (
        <div className={`shrink-0 border-t ${ui.card}`}>
          <div className="grid grid-cols-3 gap-1 p-1.5">
            <button type="button" onClick={() => batchPhotoInputRef.current?.click()} className={`h-9 rounded-xl border text-[11.5px] font-bold ${ui.btn}`}>사진 일괄 누끼</button>
            <button type="button" onClick={() => { if (canvasMode === 'simulate') { setCanvasMode('edit'); setPtPlaying(false); } else { setCanvasMode('simulate'); setSimTimeClamped(0); setPtPlaying(true); } }} className={`h-9 rounded-xl border text-[11.5px] font-bold ${canvasMode === 'simulate' ? 'bg-amber-600 text-white' : ui.btn}`}>{canvasMode === 'simulate' ? '편집 복귀' : 'How-To 시뮬'}</button>
            <button type="button" disabled={recording} onClick={() => handleExportVideo('9:16')} className="h-9 rounded-xl bg-rose-600 text-white text-[11.5px] font-black">{recording ? `${recordPct}%` : '릴스 저장'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
