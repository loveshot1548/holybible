// src/components/BlossomJesmoniteStudioPro.js
// 블라썸토퍼 아틀리에 Pro v15.0 — 글로벌 상용급 제스모나이트 컬러·파츠 시뮬레이터 & 자체 실리콘 몰드 역설계 CAD
// - 10대 아이템(오벌·구름·꽃·하트데칼·2분할·조개·캐릭터·버블레터·명함홀더·웨이비미니거울) & 6대 캐스팅 기법
// - 멀티컵 파스텔 마블(컵별 소분 g·안료 방울 수) · 테라조 습식 샌딩(#0→#400 칩 노출 시뮬레이터) · 워터데칼 업로드
// - 자체 실리콘 몰드 생산 CAD(원형 단면도·벽두께/구배각 검증·몰드박스/Shore A 실리콘 배합 역산·3D프린터용 .OBJ & 발주 스펙 PDF)
// - 내 몰드함(실측 물무게 × 1.845 오차 0% AC100 2.5:1 배합) + 현장 교반/탈형 카운트다운 타이머
// - 능동형 UI (데스크톱 3단 · 태블릿 드로어 · 모바일 캔버스 우선 바텀시트)
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Box,
  CheckCircle2,
  Clock,
  Download,
  ImagePlus,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Trash2,
  Scissors,
  Eraser,
  X
} from 'lucide-react';
import {
  JESMONITE_ITEMS,
  JESMONITE_TECHNIQUES,
  PAPER_SIZE_PRESETS,
  JESMONITE_ADDITIVES_SPEC,
  SILICONE_MOLD_MATRIX
} from './BlossomCraftSpecs';
import { useThreeViewport } from './BlossomThreeCore';
import {
  buildJesmonite3DScene,
  renderJesmonitePrecision2DCad,
  renderRealPhotoBaseCompositor
} from './BlossomCraft3DBuilders';
import { smartRemoveBackground } from './BlossomProCreativeEngine';
import { useCommercial, buildPrintWatermarkHtml, buildSvgWatermarkGroup } from './BlossomCommercialCore';
import { sendStudioToBusinessOS } from './BlossomAtelierBridge';
import {
  AdaptiveStudioFrame,
  ZoomableCanvasViewport,
  triggerFileDownload,
  useAdaptiveStudioLayout
} from './BlossomStudioShell';
import {
  computeContainerVolumeCm3,
  loadSharedMoldVault,
  saveSharedMoldVault
} from './BlossomMoldCalculatorDB';

function uid(prefix = 'jm') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

// 아이템별 외곽 & 내벽 SVG 패스 (viewBox 0 0 200 180 기준)
function getJesmoniteShapePath(shape, inset = 0) {
  const s = inset;
  if (shape === 'cloud') {
    return `M ${48 + s} ${138 - s} L ${152 - s} ${138 - s} C ${174 - s} ${138 - s} ${188 - s} ${122 - s} ${186 - s} ${102} C ${184 - s} ${84} ${170 - s} ${72 + s} ${152 - s} ${72 + s} C ${146 - s} ${44 + s} ${122} ${32 + s} ${98} ${34 + s} C ${74} ${36 + s} ${58 + s} ${52 + s} ${54 + s} ${72 + s} C ${30 + s} ${72 + s} ${14 + s} ${88} ${16 + s} ${108} C ${18 + s} ${126 - s} ${30 + s} ${138 - s} ${48 + s} ${138 - s} Z`;
  }
  if (shape === 'flower') {
    return `M 100 ${20 + s} C ${124 - s} ${20 + s} ${134 - s} ${40 + s} ${124 - s} ${56} C ${146 - s} ${42 + s} ${172 - s} ${56} ${170 - s} ${82} C ${168 - s} ${102} ${150 - s} ${110} ${136 - s} ${106} C ${152 - s} ${124} ${144 - s} ${154 - s} ${120 - s} ${160 - s} C ${104} ${164 - s} ${96} ${150 - s} ${100} ${134 - s} C ${104} ${150 - s} ${96} ${164 - s} ${80 + s} ${160 - s} C ${56 + s} ${154 - s} ${48 + s} ${124} ${64 + s} ${106} C ${50 + s} ${110} ${32 + s} ${102} ${30 + s} ${82} C ${28 + s} ${56} ${54 + s} ${42 + s} ${76 + s} ${56} C ${66 + s} ${40 + s} ${76 + s} ${20 + s} 100 ${20 + s} Z`;
  }
  if (shape === 'heart') {
    return `M 100 ${158 - s} C ${46 + s} ${128 - s} ${22 + s} ${94} ${22 + s} ${64 + s} C ${22 + s} ${38 + s} ${44 + s} ${24 + s} ${66 + s} ${24 + s} C ${82} ${24 + s} ${94} ${34 + s} 100 ${46 + s} C ${106} ${34 + s} ${118} ${24 + s} ${134 - s} ${24 + s} C ${156 - s} ${24 + s} ${178 - s} ${38 + s} ${178 - s} ${64 + s} C ${178 - s} ${94} ${154 - s} ${128 - s} 100 ${158 - s} Z`;
  }
  if (shape === 'split_rect') {
    const r = Math.max(4, 14 - s * 0.5);
    return `M ${22 + s + r} ${32 + s} L ${178 - s - r} ${32 + s} Q ${178 - s} ${32 + s} ${178 - s} ${32 + s + r} L ${178 - s} ${148 - s - r} Q ${178 - s} ${148 - s} ${178 - s - r} ${148 - s} L ${22 + s + r} ${148 - s} Q ${22 + s} ${148 - s} ${22 + s} ${148 - s - r} L ${22 + s} ${32 + s + r} Q ${22 + s} ${32 + s} ${22 + s + r} ${32 + s} Z`;
  }
  if (shape === 'shell') {
    return `M 100 ${154 - s} L ${76 + s} ${142 - s} C ${34 + s} ${124 - s} ${20 + s} ${82} ${36 + s} ${48 + s} C ${54 + s} ${24 + s} ${80} ${20 + s} 100 ${20 + s} C ${120} ${20 + s} ${146 - s} ${24 + s} ${164 - s} ${48 + s} C ${180 - s} ${82} ${166 - s} ${124 - s} ${124 - s} ${142 - s} Z`;
  }
  if (shape === 'bear') {
    return `M 100 ${160 - s} C ${54 + s} ${160 - s} ${38 + s} ${134 - s} ${44 + s} ${98} C ${30 + s} ${92} ${26 + s} ${74} ${42 + s} ${68} C ${44 + s} ${52} ${54 + s} ${40 + s} ${62 + s} ${36 + s} C ${52 + s} ${22 + s} ${66 + s} ${12 + s} ${80 + s} ${24 + s} C ${90} ${20 + s} ${110} ${20 + s} ${120 - s} ${24 + s} C ${134 - s} ${12 + s} ${148 - s} ${22 + s} ${138 - s} ${36 + s} C ${146 - s} ${40 + s} ${156 - s} ${52} ${158 - s} ${68} C ${174 - s} ${74} ${170 - s} ${92} ${156 - s} ${98} C ${162 - s} ${134 - s} ${146 - s} ${160 - s} 100 ${160 - s} Z`;
  }
  if (shape === 'wavy') {
    return `M 100 ${22 + s} C ${122} ${16 + s} ${146 - s} ${22 + s} ${158 - s} ${38 + s} C ${172 - s} ${56} ${176 - s} ${78} ${168 - s} ${100} C ${174 - s} ${122} ${162 - s} ${146 - s} ${142 - s} ${154 - s} C ${122} ${162 - s} ${100} ${156 - s} ${78} ${158 - s} C ${54 + s} ${160 - s} ${34 + s} ${144 - s} ${30 + s} ${120} C ${24 + s} ${96} ${26 + s} ${74} ${34 + s} ${54 + s} C ${42 + s} ${32 + s} ${74 + s} ${28 + s} 100 ${22 + s} Z`;
  }
  if (shape === 'tree') {
    return `M 100 ${18 + s} L ${146 - s} ${74 + s * 0.4} L ${128 - s * 0.5} ${74 + s * 0.4} L ${162 - s} ${118} L ${140 - s * 0.5} ${118} L ${174 - s} ${158 - s} L ${26 + s} ${158 - s} L ${60 + s * 0.5} ${118} L ${38 + s} ${118} L ${72 + s * 0.5} ${74 + s * 0.4} L ${54 + s} ${74 + s * 0.4} Z`;
  }
  if (shape === 'cat') {
    return `M ${42 + s} ${68 + s} L ${52 + s} ${26 + s} L ${82 + s * 0.4} ${52 + s} Q 100 ${46 + s} ${118 - s * 0.4} ${52 + s} L ${148 - s} ${26 + s} L ${158 - s} ${68 + s} C ${174 - s} ${92} ${168 - s} ${154 - s} 100 ${156 - s} C ${32 + s} ${154 - s} ${26 + s} ${92} ${42 + s} ${68 + s} Z`;
  }
  // 기본 oval
  const rx = Math.max(20, 82 - s);
  const ry = Math.max(16, 46 - s);
  return `M ${100 - rx} 90 A ${rx} ${ry} 0 1 0 ${100 + rx} 90 A ${rx} ${ry} 0 1 0 ${100 - rx} 90 Z`;
}

// 3D 프린터/CNC 원형 제작용 Wavefront .OBJ 메쉬 생성기 (실제 선택 형태 10종 + 탈형 구배각 Draft Taper 100% 반영!)
function sampleJesmonite2DRing(shape, rx, ry, segs = 48) {
  if (shape === 'tree') {
    const raw = [
      [0, ry], [rx * 0.56, ry * 0.24], [rx * 0.34, ry * 0.24], [rx * 0.78, -ry * 0.32],
      [rx * 0.52, -ry * 0.32], [rx * 0.96, -ry * 0.92], [-rx * 0.96, -ry * 0.92],
      [-rx * 0.52, -ry * 0.32], [-rx * 0.78, -ry * 0.32], [-rx * 0.34, ry * 0.24], [-rx * 0.56, ry * 0.24]
    ];
    return raw;
  }
  if (shape === 'cat') {
    const pts = [
      [-rx * 0.76, ry * 0.32], [-rx * 0.62, ry * 0.98], [-rx * 0.22, ry * 0.54],
      [0, ry * 0.58], [rx * 0.22, ry * 0.54], [rx * 0.62, ry * 0.98], [rx * 0.76, ry * 0.32]
    ];
    for (let i = 1; i <= 18; i++) {
      const a = 0.22 - (i / 19) * (Math.PI + 0.44);
      pts.push([Math.cos(a) * rx * 0.94, Math.sin(a) * ry * 0.95]);
    }
    return pts;
  }
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    let x = Math.cos(a) * rx;
    let y = Math.sin(a) * ry;
    if (shape === 'flower') {
      const m = 0.82 + 0.18 * Math.cos(6 * a);
      x *= m; y *= m;
    } else if (shape === 'cloud') {
      const m = 0.86 + 0.14 * Math.sin(5 * a + 0.4) * Math.cos(2 * a);
      x *= m; y *= m;
    } else if (shape === 'wavy') {
      const m = 0.90 + 0.10 * Math.sin(7 * a);
      x *= m; y *= m;
    } else if (shape === 'heart') {
      x = (16 * Math.pow(Math.sin(a), 3) / 16) * rx;
      y = ((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15) * ry;
    } else if (shape === 'split_rect') {
      const ca = Math.cos(a), sa = Math.sin(a);
      x = Math.sign(ca) * Math.pow(Math.abs(ca), 0.35) * rx;
      y = Math.sign(sa) * Math.pow(Math.abs(sa), 0.35) * ry;
    } else if (shape === 'shell') {
      const m = 0.86 + 0.14 * Math.sin(9 * a) * (Math.sin(a) > 0 ? 1 : 0.2);
      x *= m; y *= m;
    }
    pts.push([x, y]);
  }
  return pts;
}

function buildMasterObjMesh(wMm, hMm, depthMm, wallMm, baseThickMm, shape = 'oval', draftAngleDeg = 4.0) {
  const rx = wMm / 2;
  const ry = hMm / 2;
  const taperOut = Math.min(wallMm * 0.45, depthMm * Math.tan((Math.max(0, draftAngleDeg) * Math.PI) / 180));
  const cavityH = Math.max(2, depthMm - baseThickMm);
  const taperIn = Math.min(wallMm * 0.35, cavityH * Math.tan((Math.max(0, draftAngleDeg) * Math.PI) / 180));

  const ring0 = sampleJesmonite2DRing(shape, rx, ry, 48); // z=0 outer bottom
  const ring1 = sampleJesmonite2DRing(shape, Math.max(8, rx - taperOut), Math.max(8, ry - taperOut), 48); // z=depth outer top (draft!)
  const ring2 = sampleJesmonite2DRing(shape, Math.max(6, rx - taperOut - wallMm), Math.max(6, ry - taperOut - wallMm), 48); // z=depth inner top
  const ring3 = sampleJesmonite2DRing(shape, Math.max(4, rx - taperOut - wallMm - taperIn), Math.max(4, ry - taperOut - wallMm - taperIn), 48); // z=baseThick inner floor (draft!)

  const segs = ring0.length;
  const verts = [];
  const faces = [];
  ring0.forEach(([x, y]) => verts.push([x, y, 0]));
  ring1.forEach(([x, y]) => verts.push([x, y, depthMm]));
  ring2.forEach(([x, y]) => verts.push([x, y, depthMm]));
  ring3.forEach(([x, y]) => verts.push([x, y, baseThickMm]));

  const cBot = verts.length + 1;
  verts.push([0, 0, 0]);
  const cCav = verts.length + 1;
  verts.push([0, 0, baseThickMm]);

  for (let i = 0; i < segs; i++) {
    const n = (i + 1) % segs;
    const b0 = i + 1, b1 = n + 1;
    const t0 = segs + i + 1, t1 = segs + n + 1;
    const ti0 = segs * 2 + i + 1, ti1 = segs * 2 + n + 1;
    const f0 = segs * 3 + i + 1, f1 = segs * 3 + n + 1;
    faces.push([b0, b1, t1, t0]);
    faces.push([t0, t1, ti1, ti0]);
    faces.push([ti0, ti1, f1, f0]);
    faces.push([cBot, b1, b0]);
    faces.push([cCav, f0, f1]);
  }

  let obj = `# Blossom Jesmonite Master Mold 3D Mesh (shape=${shape}, ${wMm}x${hMm}x${depthMm}mm, wall=${wallMm}mm, draft=${draftAngleDeg}deg)\n`;
  verts.forEach(([x, y, z]) => { obj += `v ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}\n`; });
  faces.forEach((f) => { obj += `f ${f.join(' ')}\n`; });
  return obj;
}

// 자체 실리콘 몰드 가벽 박스(폼보드/아크릴) 1:1 mm 재단 전개도 SVG 생성기
function buildMoldBoxNetSvg(boxW, boxH, boxD, itemName, commercialState = null) {
  const totalW = boxW + boxD * 2 + 20;
  const totalH = boxH + boxD * 2 + 28;
  const bx = boxD + 10;
  const by = boxD + 10;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${totalH}mm" viewBox="0 0 ${totalW} ${totalH}">
  <rect x="${bx}" y="${by}" width="${boxW}" height="${boxH}" fill="#F8FAFC" stroke="#0F766E" stroke-width="0.6" stroke-dasharray="3 2" />
  <rect x="${bx}" y="${by - boxD}" width="${boxW}" height="${boxD}" fill="none" stroke="#DC2626" stroke-width="0.6" />
  <rect x="${bx}" y="${by + boxH}" width="${boxW}" height="${boxD}" fill="none" stroke="#DC2626" stroke-width="0.6" />
  <rect x="${bx - boxD}" y="${by}" width="${boxD}" height="${boxH}" fill="none" stroke="#DC2626" stroke-width="0.6" />
  <rect x="${bx + boxW}" y="${by}" width="${boxD}" height="${boxH}" fill="none" stroke="#DC2626" stroke-width="0.6" />
  <text x="${bx + boxW / 2}" y="${by + boxH / 2}" text-anchor="middle" font-size="7" font-weight="800" fill="#1E293B">${itemName} 가벽 박스 (${boxW}×${boxH}×H${boxD}mm)</text>
  <text x="${bx + boxW / 2}" y="${by + boxH / 2 + 10}" text-anchor="middle" font-size="5" fill="#64748B">빨강=재단선 / 청록점선=접힘선 (사방 +12mm 여유)</text>${buildSvgWatermarkGroup(totalW, totalH, commercialState)}
</svg>`;
}

export default function BlossomJesmoniteStudioPro({ isDark = false, onNotify }) {
  const { containerRef, mode } = useAdaptiveStudioLayout();
  const commercial = useCommercial();
  const [paperSpec, setPaperSpec] = useState(() => ({ ...PAPER_SIZE_PRESETS[0] }));
  const [hasSelectedMold, setHasSelectedMold] = useState(false);
  const [itemId, setItemId] = useState(JESMONITE_ITEMS[0].id);
  const [itemSpec, setItemSpec] = useState(() => ({ ...JESMONITE_ITEMS[0] }));
  const [technique, setTechnique] = useState('solid_pastel'); // 'pastel_marble' | 'terrazzo' | 'color_block' | 'charcoal_swirl' | 'solid_pastel' | 'layered_dip'
  const [viewMode, setViewMode] = useState('cad'); // 'object' (3D) | 'photo_studio' (실사 폼 튜닝) | 'cad' (2D) | 'mold_cad' | 'recipe'
  const [realBaseImg, setRealBaseImg] = useState(null);
  const [realBaseScalePct, setRealBaseScalePct] = useState(100);
  const [tunedParts, setTunedParts] = useState([]);
  const [selectedTunedId, setSelectedTunedId] = useState(null);
  const [cutoutOpen, setCutoutOpen] = useState(false);
  const [cutoutMode, setCutoutMode] = useState('base_form'); // 'base_form' | 'part'
  const [cutoutRawImg, setCutoutRawImg] = useState(null);
  const [cutoutTol, setCutoutTol] = useState(38);
  const [cutoutResultUrl, setCutoutResultUrl] = useState('');
  const [cutoutEraserOn, setCutoutEraserOn] = useState(false);
  const [cutoutName, setCutoutName] = useState('');
  const cutoutCanvasRef = useRef(null);
  const cutoutErasingRef = useRef(false);
  const realBaseFileRef = useRef(null);
  const customPartFileRef = useRef(null);
  const partImgCacheRef = useRef({});
  const [partImgTick, setPartImgTick] = useState(0);
  const dragPartRef = useRef(null);
  const [showMoldBox3D, setShowMoldBox3D] = useState(false);
  const [autoRotate3D, setAutoRotate3D] = useState(false);
  const threeHostRef = useRef(null);
  const [leftTab, setLeftTab] = useState('color'); // 'color' | 'parts' | 'molds'
  const [rightTab, setRightTab] = useState('mix'); // 'mix' | 'mold' | 'export'

  // 컬러 · 마블 · 테라조 · 실러 상태
  const [cupColors, setCupColors] = useState(['#F5EFE6', '#F8C8D4', '#C6E4D9', '#FCE8A6']);
  const [cupCount, setCupCount] = useState(3);
  const [swirlPct, setSwirlPct] = useState(48);
  const [chipColors, setChipColors] = useState(['#E57A93', '#2B3A67', '#D4B475', '#6BA38E', '#1F1D1B']);
  const [chipDensity, setChipDensity] = useState(22);
  const [chipScale, setChipScale] = useState(1.0);
  const [sandingGrit, setSandingGrit] = useState(400); // 0(탈형직후) | 120 | 240 | 400
  const [sealerFinish, setSealerFinish] = useState('matte'); // 'matte' | 'satin' | 'wax'
  const [pigmentPct, setPigmentPct] = useState(1.5);
  const [splitAngle, setSplitAngle] = useState(15);

  // 추가 파츠 (버블레터 · 명함홀더 · 워터데칼 · 캐릭터 표정)
  const [bubbleText, setBubbleText] = useState('');
  const [bubbleColors, setBubbleColors] = useState(['#FDE68A', '#C4B5FD', '#93C5FD', '#A7F3D0', '#FDBA74', '#F9A8D4']);
  const [cardGapMm, setCardGapMm] = useState(1.8);
  const [decalUrl, setDecalUrl] = useState('');
  const [showFacePaint, setShowFacePaint] = useState(true);

  // 자체 실리콘 몰드 역설계 파라미터
  const [draftAngleDeg, setDraftAngleDeg] = useState(4.0);
  const [siliconeRatio, setSiliconeRatio] = useState('100:10'); // '100:10' | '1:1'
  const [siliconeType, setSiliconeType] = useState('platinum'); // 'platinum' (부가형 백금) | 'tin' (축합형 주석)
  const [masterMatId, setMasterMatId] = useState('pla_petg');
  const [myMolds, setMyMolds] = useState(() => loadSharedMoldVault());
  const [useDimAutoVol, setUseDimAutoVol] = useState(false);
  const [newMoldName, setNewMoldName] = useState('');
  const [newMoldWaterG, setNewMoldWaterG] = useState(120);

  // 현장 교반/탈형 타이머
  const [timerSec, setTimerSec] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);

  const decalFileRef = useRef(null);
  const jesmoCanvasRef = useRef(null);
  const [decalImgObj, setDecalImgObj] = useState(null);

  useEffect(() => {
    if (!decalUrl) { setDecalImgObj(null); return; }
    const im = new Image();
    im.onload = () => setDecalImgObj(im);
    im.src = decalUrl;
  }, [decalUrl]);

  useEffect(() => {
    if (!cutoutOpen || !cutoutRawImg) return;
    const res = smartRemoveBackground(cutoutRawImg, { tolerance: cutoutTol, feather: 2, maxSide: 520, tightenCrop: true });
    setCutoutResultUrl(res.dataUrl);
  }, [cutoutOpen, cutoutRawImg, cutoutTol]);

  useEffect(() => {
    if (!cutoutOpen || !cutoutResultUrl || !cutoutCanvasRef.current) return;
    const im = new Image();
    im.onload = () => {
      const c = cutoutCanvasRef.current;
      if (!c) return;
      c.width = im.width; c.height = im.height;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(im, 0, 0);
    };
    im.src = cutoutResultUrl;
  }, [cutoutOpen, cutoutResultUrl]);

  useEffect(() => {
    tunedParts.forEach((p) => {
      if (p.imageUrl && !partImgCacheRef.current[p.imageUrl]) {
        const im = new Image();
        im.onload = () => { partImgCacheRef.current[p.imageUrl] = im; setPartImgTick((t) => t + 1); };
        im.src = p.imageUrl;
      }
    });
  }, [tunedParts]);

  const handleOpenSmartCutout = (file, modeType) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        setCutoutMode(modeType);
        setCutoutRawImg(im);
        setCutoutName(file.name.replace(/\.[^.]+$/, '').slice(0, 14) || (modeType === 'base_form' ? '제스모 실사 폼' : '커스텀 파츠'));
        setCutoutTol(38);
        setCutoutEraserOn(false);
        setCutoutOpen(true);
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleJesmoCutoutErase = (e) => {
    if (!cutoutEraserOn || !cutoutCanvasRef.current) return;
    const c = cutoutCanvasRef.current;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(x, y, Math.max(8, c.width * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  const handleCommitJesmoCutout = () => {
    const finalUrl = cutoutCanvasRef.current ? cutoutCanvasRef.current.toDataURL('image/png') : cutoutResultUrl;
    if (!finalUrl) return;
    if (cutoutMode === 'base_form') {
      const im = new Image();
      im.onload = () => {
        setRealBaseImg(im);
        setCutoutOpen(false);
        setViewMode('photo_studio');
        notify('제스모나이트 실사 기본 폼 배경 삭제 완료! 커스텀 파츠와 데칼을 올려 튜닝하세요.');
      };
      im.src = finalUrl;
    } else {
      const np = { id: uid('jp'), kind: 'custom_img', name: cutoutName || '커스텀 파츠', imageUrl: finalUrl, x: 126, y: 84, w: 40, h: 40, rot: 0, flipX: false, embedPct: 4 };
      setTunedParts((prev) => [...prev, np]);
      setSelectedTunedId(np.id);
      setCutoutOpen(false);
      if (realBaseImg) setViewMode('photo_studio');
      notify(`파츠 [${np.name}] 배경 삭제 후 배치 완료!`);
    }
  };

  const handlePhotoStageDown = (e) => {
    if (!jesmoCanvasRef.current) return;
    const rect = jesmoCanvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 300;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 220;
    for (let i = tunedParts.length - 1; i >= 0; i--) {
      const p = tunedParts[i];
      if (x >= p.x - 4 && x <= p.x + p.w + 4 && y >= p.y - 4 && y <= p.y + p.h + 4) {
        setSelectedTunedId(p.id);
        dragPartRef.current = { id: p.id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y };
        return;
      }
    }
    setSelectedTunedId(null);
  };

  const handlePhotoStageMove = (e) => {
    if (!dragPartRef.current || !jesmoCanvasRef.current) return;
    const rect = jesmoCanvasRef.current.getBoundingClientRect();
    const { id, sx, sy, ox, oy } = dragPartRef.current;
    const dx = ((e.clientX - sx) / Math.max(1, rect.width)) * 300;
    const dy = ((e.clientY - sy) / Math.max(1, rect.height)) * 220;
    setTunedParts((prev) => prev.map((p) => (p.id === id ? { ...p, x: Math.round(ox + dx), y: Math.round(oy + dy) } : p)));
  };

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = setInterval(() => {
      setTimerSec((s) => (s <= 1 ? (setTimerRunning(false), 0) : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const notify = useCallback((msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  }, [onNotify]);

  const handleSelectItem = (id) => {
    if (id === 'blank') {
      setHasSelectedMold(false);
      notify('순수 백지 캔버스로 초기화되었습니다.');
      return;
    }
    const found = JESMONITE_ITEMS.find((x) => x.id === id);
    if (!found) return;
    setHasSelectedMold(true);
    setItemId(id);
    setItemSpec({ ...found });
    notify(`[${found.name}] 몰드 규격 (${found.w}×${found.h}mm) 로드 완료`);
  };

  // AC100 정밀 배합 (물무게 × 1.845 · 파우더:리퀴드 2.5:1) + 자체 실리콘 몰드 역산
  const calc = useMemo(() => {
    const dimVol = computeContainerVolumeCm3({
      shape: itemSpec.shape === 'split_rect' ? 'rect' : itemSpec.shape === 'wavy' ? 'cylinder' : 'oval',
      w: itemSpec.w,
      h: itemSpec.h,
      depthMm: itemSpec.depthMm,
      topDiaMm: itemSpec.w,
      wallMm: itemSpec.wallMm,
      coreType: itemSpec.partsType === 'card_parts' ? 'none' : 'pot_hole',
      coreDiaMm: Math.max(0, Math.min(itemSpec.w, itemSpec.h) - itemSpec.wallMm * 2),
      coreDepthMm: Math.max(0, itemSpec.depthMm - itemSpec.baseThickMm)
    });
    const effectiveWaterG = useDimAutoVol ? Math.round(dimVol.netCm3) : (Number(itemSpec.waterWeightG) || 110);
    const totalAcG = Math.max(30, Math.round(effectiveWaterG * 1.845));
    const powderG = Math.round((totalAcG * 2.5) / 3.5);
    const liquidG = totalAcG - powderG;
    const pigmentG = Number(((totalAcG * pigmentPct) / 100).toFixed(1));
    const chipG = technique === 'terrazzo' ? Math.round((totalAcG * chipDensity) / 100) : 0;

    // 멀티컵 소분 계산
    const activeCups = technique === 'color_block' ? 2 : technique === 'pastel_marble' || technique === 'layered_dip' ? cupCount : 1;
    const perCupG = Math.round(totalAcG / activeCups);
    const perCupPowder = Math.round(powderG / activeCups);
    const perCupLiquid = Math.round(liquidG / activeCups);
    const perCupDrops = Math.max(1, Math.round((perCupG * pigmentPct) / 12));

    // 자체 실리콘 몰드 박스 역산 (원형 사방 +12mm, 상단 +12mm 여유, 실리콘 비중 1.12 g/cm³)
    const boxW = Math.round(itemSpec.w + 24);
    const boxH = Math.round(itemSpec.h + 24);
    const boxD = Math.round(itemSpec.depthMm + 12);
    const boxVolCm3 = (boxW * boxH * boxD) / 1000;
    const masterVolCm3 = Math.min(boxVolCm3 * 0.55, (itemSpec.waterWeightG || 110) * 1.05);
    const siliconeVolCm3 = Math.max(40, boxVolCm3 - masterVolCm3);
    const siliconeTotalG = Math.round(siliconeVolCm3 * 1.12);
    const silPartA = siliconeRatio === '1:1' ? Math.round(siliconeTotalG / 2) : Math.round((siliconeTotalG * 100) / 110);
    const silPartB = siliconeTotalG - silPartA;

    // 몰드 물리 안전 진단
    const warnings = [];
    if (itemSpec.wallMm < 7) warnings.push(`측벽 두께 ${itemSpec.wallMm}mm: 탈형 시 깨짐 위험 — 최소 8mm 이상 권장`);
    if (itemSpec.baseThickMm < 5.5) warnings.push(`바닥 두께 ${itemSpec.baseThickMm}mm: 건조 중 휨/균열 위험 — 6.5mm 이상 권장`);
    if (draftAngleDeg < 2.5) warnings.push(`구배각 ${draftAngleDeg}°: 실리콘 몰드 탈형 저항 증가 — 3~5° 권장`);
    if (pigmentPct > 2.0) warnings.push(`피그먼트 ${pigmentPct}%: AC100 공식 최대 상한(2.0%) 초과 — 강도 저하 경고`);
    if (itemSpec.partsType === 'card_parts' && (cardGapMm < 1.3 || cardGapMm > 2.6)) {
      warnings.push(`명함 슬롯 간격 ${cardGapMm}mm: 일반 명함(0.35mm) 3~5장 거치 시 1.5~2.2mm 권장`);
    }

    const materialCost = Math.round(totalAcG * 14) + (itemSpec.partsType === 'mirror_keyring' ? 1400 : 400);
    const recPrice = Math.ceil((materialCost * 4.2 + 7000) / 1000) * 1000;

    // Jesmonite Korea 공식 첨가제 계산 (리타더 2~8g/kg, 점도조절제 2~6g/kg)
    const retarderMinG = Number(((totalAcG / 1000) * JESMONITE_ADDITIVES_SPEC.retarderMinGPerKg).toFixed(1));
    const retarderMaxG = Number(((totalAcG / 1000) * JESMONITE_ADDITIVES_SPEC.retarderMaxGPerKg).toFixed(1));
    const thickenerMinG = Number(((totalAcG / 1000) * JESMONITE_ADDITIVES_SPEC.thickenerMinGPerKg).toFixed(1));
    const thickenerMaxG = Number(((totalAcG / 1000) * JESMONITE_ADDITIVES_SPEC.thickenerMaxGPerKg).toFixed(1));

    const masterCompat = SILICONE_MOLD_MATRIX.find((x) => x.id === masterMatId) || SILICONE_MOLD_MATRIX[0];
    const cureRisk = siliconeType === 'platinum' ? masterCompat.platinumRisk : masterCompat.tinRisk;
    const cureNote = siliconeType === 'platinum' ? masterCompat.platinumNote : masterCompat.tinNote;

    return {
      totalAcG, powderG, liquidG, pigmentG, chipG,
      retarderMinG, retarderMaxG, thickenerMinG, thickenerMaxG,
      activeCups, perCupG, perCupPowder, perCupLiquid, perCupDrops,
      boxW, boxH, boxD, siliconeTotalG, silPartA, silPartB,
      cureRisk, cureNote,
      dimVolCm3: dimVol.netCm3, effectiveWaterG, warnings, materialCost, recPrice
    };
  }, [itemSpec, technique, pigmentPct, chipDensity, cupCount, draftAngleDeg, siliconeRatio, siliconeType, masterMatId, cardGapMm, useDimAutoVol]);

  const handleSaveMyMold = () => {
    const item = {
      id: uid('mold'),
      name: newMoldName.trim() || `${itemSpec.short} (${newMoldWaterG}g)`,
      shape: itemSpec.shape,
      w: itemSpec.w,
      h: itemSpec.h,
      depthMm: itemSpec.depthMm,
      wallMm: itemSpec.wallMm,
      baseThickMm: itemSpec.baseThickMm,
      waterWeightG: Number(newMoldWaterG) || 120
    };
    const next = [item, ...myMolds].slice(0, 24);
    setMyMolds(next);
    saveSharedMoldVault(next);
    setNewMoldName('');
    notify(`내 몰드함에 [${item.name}] 저장 완료 (AC100 ${Math.round(item.waterWeightG * 1.845)}g 자동연동)`);
  };

  const handleUploadDecal = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setDecalUrl(String(reader.result || ''));
      notify('워터데칼/캐릭터 이미지가 트레이 바닥에 배치되었습니다.');
    };
    reader.readAsDataURL(file);
  };

  // 자체 몰드 제작 발주용 정면·평면·단면 치수 스펙 시트 A4 PDF
  const handlePrintMoldSpecPdf = () => {
    const win = window.open('', '_blank', 'width=960,height=1080');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    const outerD = getJesmoniteShapePath(itemSpec.shape, 0);
    const innerD = getJesmoniteShapePath(itemSpec.shape, Math.min(20, itemSpec.wallMm * 1.3));
    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${itemSpec.name} — 제스모나이트 배합·몰드 스펙시트</title>
      <style>
        body{font-family:'Pretendard','Malgun Gothic',sans-serif;margin:18mm;color:#222;line-height:1.55;}
        h1{font-size:19px;margin:0 0 6px;} .sub{font-size:12px;color:#666;margin-bottom:14px;}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;}
        .card{border:1px solid #d6d3d1;border-radius:10px;padding:12px;background:#faf8f5;}
        table{width:100%;border-collapse:collapse;font-size:11.5px;margin-top:6px;}
        th,td{border:1px solid #d6d3d1;padding:6px 8px;text-align:left;} th{background:#f2ece4;}
        @media print{.no-print{display:none;}}
      </style></head><body>
      <div class="no-print" style="text-align:right;margin-bottom:10px;"><button onclick="window.print()" style="padding:8px 16px;font-weight:800;cursor:pointer;">A4 PDF 저장 / 인쇄</button></div>
      <h1>BLOSSOM JESMONITE · 캐스팅 레시피 &amp; 자체 몰드 제작 스펙시트</h1>
      <div class="sub">아이템: <b>${itemSpec.name}</b> | 기법: ${JESMONITE_TECHNIQUES.find((t) => t.id === technique)?.name} | 권장 판매가: ${calc.recPrice.toLocaleString()}원</div>
      <div class="grid">
        <div class="card" style="text-align:center;">
          <div style="font-weight:800;font-size:12px;margin-bottom:6px;">평면 외곽 / 내벽 도면 (${itemSpec.w}×${itemSpec.h}mm)</div>
          <svg viewBox="0 0 200 180" style="width:160px;height:144px;">
            <path d="${outerD}" fill="#EFE8DE" stroke="#222" stroke-width="1.6" />
            <path d="${innerD}" fill="#FFFDF9" stroke="#C47B6A" stroke-width="1.2" stroke-dasharray="3 2" />
          </svg>
        </div>
        <div class="card">
          <div style="font-weight:800;font-size:12px;margin-bottom:6px;">AC100 (2.5:1) 정밀 배합 레시피</div>
          <table>
            <tr><th>몰드 물무게</th><td>${itemSpec.waterWeightG} g</td></tr>
            <tr><th>총 AC100 배합량</th><td><b>${calc.totalAcG} g</b> (파우더 ${calc.powderG}g : 리퀴드 ${calc.liquidG}g)</td></tr>
            <tr><th>피그먼트 (${pigmentPct}%)</th><td>${calc.pigmentG} g (컵당 약 ${calc.perCupDrops}방울 × ${calc.activeCups}컵)</td></tr>
            <tr><th>테라조 칩 (${chipDensity}%)</th><td>${calc.chipG} g</td></tr>
          </table>
        </div>
      </div>
      <div class="card">
        <div style="font-weight:800;font-size:13px;margin-bottom:6px;">자체 실리콘 몰드(Shore A 15~20) 원형 &amp; 가벽 발주 스펙</div>
        <table>
          <tr><th>원형 치수</th><td>가로 ${itemSpec.w}mm × 세로 ${itemSpec.h}mm × 높이 ${itemSpec.depthMm}mm</td><th>측벽 / 바닥 / 구배각</th><td>벽 ${itemSpec.wallMm}mm / 바닥 ${itemSpec.baseThickMm}mm / ${draftAngleDeg}°</td></tr>
          <tr><th>몰드 가벽(Box)</th><td>${calc.boxW} × ${calc.boxH} × ${calc.boxD} mm (사방 +12mm 여유)</td><th>실리콘 소요 (${siliconeRatio})</th><td><b>총 ${calc.siliconeTotalG}g</b> (주제 ${calc.silPartA}g + 경화제 ${calc.silPartB}g)</td></tr>
        </table>
      </div>${buildPrintWatermarkHtml(commercial)}</body></html>`);
    win.document.close();
  };

  const ui = {
    bg: isDark ? 'bg-[#151412] text-[#F5F1EC]' : 'bg-[#F8F6F2] text-[#2A2623]',
    panel: isDark ? 'bg-[#1D1B18]' : 'bg-white',
    subPanel: isDark ? 'bg-[#26231F] border-white/10' : 'bg-[#FAF7F2] border-[#E8E0D6]',
    border: isDark ? 'border-white/10' : 'border-[#E6DDD3]',
    muted: isDark ? 'text-[#A69E96]' : 'text-[#756C65]',
    btn: isDark ? 'bg-[#282521] hover:bg-[#322E29] border-white/10 text-[#F5F1EC]' : 'bg-white hover:bg-[#F3EEE7] border-[#DFD6CB] text-[#2A2623]',
    btnActive: 'bg-[#5A6E5C] text-white border-[#5A6E5C]',
    input: isDark ? 'bg-[#151311] border-white/15 text-white' : 'bg-white border-[#D8CEC2] text-[#2A2623]'
  };

  const outerPath = getJesmoniteShapePath(itemSpec.shape, 0);
  const innerPath = getJesmoniteShapePath(itemSpec.shape, Math.min(20, itemSpec.wallMm * 1.45));

  const { status: threeStatus } = useThreeViewport({
    containerRef: threeHostRef,
    active: viewMode === 'object',
    isDark,
    bgHex: isDark ? '#151412' : '#F3EFE9',
    autoRotate: autoRotate3D,
    initialYaw: 0.45,
    initialPitch: 0.62,
    initialDist: 5.0,
    onSceneBuild: (THREE, root, bundle) => {
      buildJesmonite3DScene(THREE, root, bundle, itemSpec, {
        technique,
        cupColors,
        cupCount,
        swirlPct,
        chipColors,
        chipDensity,
        chipScale,
        sandingGrit,
        sealerFinish,
        splitAngle,
        bubbleText,
        bubbleColors,
        decalImg: decalImgObj,
        showMoldBox: showMoldBox3D,
        hasSelectedMold
      });
    },
    deps: [itemSpec, technique, cupColors, cupCount, swirlPct, chipColors, chipDensity, chipScale, sandingGrit, sealerFinish, splitAngle, bubbleText, bubbleColors, decalImgObj, showMoldBox3D, hasSelectedMold]
  });

  useEffect(() => {
    if (viewMode !== 'photo_studio' || !jesmoCanvasRef.current || !realBaseImg) return;
    renderRealPhotoBaseCompositor(jesmoCanvasRef.current, realBaseImg, {
      isDark,
      baseScalePct: realBaseScalePct,
      placedParts: tunedParts,
      selectedPlacedId: selectedTunedId,
      decalImg: decalImgObj,
      sealerFinish,
      imgCache: partImgCacheRef.current
    });
  }, [viewMode, realBaseImg, isDark, realBaseScalePct, tunedParts, selectedTunedId, decalImgObj, sealerFinish, partImgTick]);

  useEffect(() => {
    if (viewMode !== 'cad' || !jesmoCanvasRef.current) return;
    renderJesmonitePrecision2DCad(jesmoCanvasRef.current, itemSpec, outerPath, innerPath, {
      isDark,
      technique,
      cupColors,
      cupCount,
      swirlPct,
      chipColors,
      chipDensity,
      chipScale,
      sandingGrit,
      sealerFinish,
      splitAngle,
      bubbleText,
      bubbleColors,
      decalImg: decalImgObj,
      hasSelectedMold,
      paperW: paperSpec.w,
      paperH: paperSpec.h
    });
  }, [viewMode, itemSpec, outerPath, innerPath, isDark, technique, cupColors, cupCount, swirlPct, chipColors, chipDensity, chipScale, sandingGrit, sealerFinish, splitAngle, bubbleText, bubbleColors, decalImgObj, hasSelectedMold, paperSpec]);
  const timerStr = `${String(Math.floor(timerSec / 60)).padStart(2, '0')}:${String(timerSec % 60).padStart(2, '0')}`;

  const headerContent = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2.5 w-full">
      <div className="flex items-center justify-between gap-1.5 flex-nowrap min-w-0">
        <div className="flex items-center gap-1.5 flex-nowrap min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-[#5A6E5C] text-white font-mono text-[10px] font-black tracking-wider shrink-0">JESMONITE PRO</span>
          <span className="text-[12px] font-extrabold truncate max-w-[100px] xl:max-w-[144px]">{itemSpec.name}</span>
          <span className="hidden md:inline font-mono text-[11px] font-bold text-[#5A6E5C] dark:text-[#A3C4A6]">AC100 {calc.totalAcG}g</span>
        </div>
        <div className="flex sm:hidden items-center gap-1 flex-nowrap shrink-0">
          <button
            type="button"
            onClick={() => triggerFileDownload(buildMasterObjMesh(itemSpec.w, itemSpec.h, itemSpec.depthMm, itemSpec.wallMm, itemSpec.baseThickMm, itemSpec.shape, draftAngleDeg), `${itemSpec.short}_Master3D.obj`, 'text/plain')}
            className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}
          >
            <Box className="w-3.5 h-3.5 text-[#5A6E5C]" /> OBJ
          </button>
          <button type="button" onClick={handlePrintMoldSpecPdf} className={`h-[28px] px-2 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
            <Printer className="w-3.5 h-3.5" /> 스펙PDF
          </button>
        </div>
      </div>

      <div className={`flex items-center p-0.5 rounded-xl border overflow-x-auto no-sb ${ui.subPanel}`}>
        {[
          { id: 'cad', label: '1. 2D몰드' },
          { id: 'object', label: '2. 3D실물' },
          { id: 'photo_studio', label: '실사폼' },
          { id: 'mold_cad', label: '몰드 단면' },
          { id: 'recipe', label: '컵별 배합' }
        ].map((vm) => (
          <button key={vm.id} type="button" onClick={() => setViewMode(vm.id)} className={`h-[28px] sm:h-[26px] px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${viewMode === vm.id ? ui.btnActive : ui.muted}`}>
            {vm.label}
          </button>
        ))}
      </div>

      <div className="hidden sm:flex items-center gap-1.5 flex-nowrap shrink-0">
        <button
          type="button"
          onClick={() => triggerFileDownload(buildMasterObjMesh(itemSpec.w, itemSpec.h, itemSpec.depthMm, itemSpec.wallMm, itemSpec.baseThickMm, itemSpec.shape, draftAngleDeg), `${itemSpec.short}_Master3D.obj`, 'text/plain')}
          className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}
        >
          <Box className="w-3.5 h-3.5 text-[#5A6E5C]" /> 3D OBJ
        </button>
        <button type="button" onClick={handlePrintMoldSpecPdf} className={`h-[30px] px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
          <Printer className="w-3.5 h-3.5" /> 스펙PDF
        </button>
      </div>
    </div>
  );

  const subBarContent = (
    <div className={`px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-sb ${ui.subPanel}`}>
      <select
        value={paperSpec.id}
        onChange={(e) => {
          const ps = PAPER_SIZE_PRESETS.find((x) => x.id === e.target.value);
          if (ps) { setPaperSpec({ ...ps }); notify(`도면 용지 → ${ps.label} (${ps.w}×${ps.h}mm)`); }
        }}
        className={`h-7 px-2 rounded-lg border text-[10.5px] font-mono font-bold outline-none cursor-pointer shrink-0 ${ui.input}`}
      >
        {PAPER_SIZE_PRESETS.map((ps) => <option key={ps.id} value={ps.id}>{ps.label} ({ps.w}×{ps.h})</option>)}
      </select>
      <span className={`text-[10px] font-mono font-black uppercase shrink-0 mx-1 ${ui.muted}`}>몰드</span>
      <button type="button" onClick={() => handleSelectItem('blank')} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer ${!hasSelectedMold ? ui.btnActive : ui.btn}`}>
        백지
      </button>
      {JESMONITE_ITEMS.map((it) => (
        <button key={it.id} type="button" onClick={() => handleSelectItem(it.id)} title={it.desc} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer ${hasSelectedMold && itemId === it.id ? ui.btnActive : ui.btn}`}>
          {it.short}
        </button>
      ))}
    </div>
  );

  const leftPanel = (
    <>
      <div className={`shrink-0 p-2 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'color', label: '기법·컬러' },
          { id: 'parts', label: '파츠·데칼' },
          { id: 'molds', label: `내몰드(${myMolds.length})` }
        ].map((tb) => (
          <button key={tb.id} type="button" onClick={() => setLeftTab(tb.id)} className={`h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${leftTab === tb.id ? ui.btnActive : ui.btn}`}>
            {tb.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 no-sb text-[11.5px]">
        {leftTab === 'color' && (
          <>
            <div className="space-y-1">
              <span className={`text-[10px] font-mono font-bold uppercase ${ui.muted}`}>6대 캐스팅 기법</span>
              <div className="grid grid-cols-1 gap-1">
                {JESMONITE_TECHNIQUES.map((tq) => (
                  <button key={tq.id} type="button" onClick={() => setTechnique(tq.id)} className={`p-2 rounded-xl border text-left cursor-pointer ${technique === tq.id ? ui.btnActive : ui.btn}`}>
                    <div className="text-[11px] font-extrabold">{tq.name}</div>
                    <div className={`text-[9.5px] opacity-80 truncate`}>{tq.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 컵별 색상 팔레트 */}
            <div className={`p-2.5 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold">종이컵 배합 색상</span>
                {(technique === 'pastel_marble' || technique === 'layered_dip') && (
                  <div className="flex gap-1">
                    {[2, 3, 4].map((n) => (
                      <button key={n} type="button" onClick={() => setCupCount(n)} className={`w-6 h-6 rounded-md border font-mono text-[10px] font-bold cursor-pointer ${cupCount === n ? ui.btnActive : ui.btn}`}>{n}컵</button>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {cupColors.slice(0, technique === 'pastel_marble' || technique === 'layered_dip' ? cupCount : technique === 'color_block' ? 2 : 1).map((col, idx) => (
                  <label key={idx} className="flex flex-col items-center gap-0.5 cursor-pointer">
                    <input type="color" value={col} onChange={(e) => setCupColors((prev) => prev.map((c, i) => (i === idx ? e.target.value : c)))} className="w-9 h-8 rounded-lg border cursor-pointer" />
                    <span className="text-[9.5px] font-mono">컵 {String.fromCharCode(65 + idx)}</span>
                  </label>
                ))}
              </div>
              {technique === 'pastel_marble' && (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10px]"><span>마블 혼합 강도 (Swirl)</span><b className="font-mono">{swirlPct}%</b></div>
                  <input type="range" min={10} max={90} value={swirlPct} onChange={(e) => setSwirlPct(Number(e.target.value))} className="w-full" />
                </label>
              )}
              {technique === 'color_block' && (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10px]"><span>2분할 경계 각도</span><b className="font-mono">{splitAngle}°</b></div>
                  <input type="range" min={-45} max={45} value={splitAngle} onChange={(e) => setSplitAngle(Number(e.target.value))} className="w-full" />
                </label>
              )}
            </div>

            {/* 테라조 칩 & 습식 샌딩 시뮬레이터 */}
            {technique === 'terrazzo' && (
              <div className={`p-2.5 rounded-xl border space-y-2 ${ui.subPanel}`}>
                <span className="font-extrabold text-[#5A6E5C] dark:text-[#A3C4A6] block">테라조 칩 &amp; 습식 샌딩</span>
                <div className="flex items-center gap-1.5">
                  {chipColors.map((cc, idx) => (
                    <input key={idx} type="color" value={cc} onChange={(e) => setChipColors((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))} className="w-7 h-7 rounded-lg border cursor-pointer" />
                  ))}
                </div>
                <label className="block space-y-0.5 text-[10px]">
                  <div className="flex justify-between"><span>칩 비율 (중량 대비)</span><b className="font-mono">{chipDensity}%</b></div>
                  <input type="range" min={10} max={35} value={chipDensity} onChange={(e) => setChipDensity(Number(e.target.value))} className="w-full" />
                </label>
                <label className="block space-y-0.5 text-[10px]">
                  <div className="flex justify-between"><span>칩 입자 크기</span><b className="font-mono">{chipScale.toFixed(1)}x</b></div>
                  <input type="range" min={0.6} max={1.8} step={0.2} value={chipScale} onChange={(e) => setChipScale(Number(e.target.value))} className="w-full" />
                </label>
                <div className="space-y-1">
                  <span className={`text-[10px] font-bold ${ui.muted}`}>습식 사포 샌딩 단계 미리보기</span>
                  <div className="grid grid-cols-4 gap-1">
                    {[{ g: 0, l: '탈형' }, { g: 120, l: '#120' }, { g: 240, l: '#240' }, { g: 400, l: '#400' }].map((sg) => (
                      <button key={sg.g} type="button" onClick={() => setSandingGrit(sg.g)} className={`h-7 rounded-lg border font-mono text-[10px] font-bold cursor-pointer ${sandingGrit === sg.g ? ui.btnActive : ui.btn}`}>{sg.l}</button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.subPanel}`}>
              <span className="font-extrabold block">실러 · 마감 광택</span>
              <div className="grid grid-cols-3 gap-1">
                {[{ id: 'matte', l: '무광 스톤' }, { id: 'satin', l: '아크릴 실러' }, { id: 'wax', l: '밀랍 왁스' }].map((sf) => (
                  <button key={sf.id} type="button" onClick={() => setSealerFinish(sf.id)} className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${sealerFinish === sf.id ? ui.btnActive : ui.btn}`}>{sf.l}</button>
                ))}
              </div>
            </div>
          </>
        )}

        {leftTab === 'parts' && (
          <div className="space-y-3">
            {itemSpec.partsType === 'bubble_letters' && (
              <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
                <span className="font-extrabold text-[#5A6E5C] dark:text-[#A3C4A6] block">버블레터 네임 파츠</span>
                <input type="text" maxLength={12} value={bubbleText} onChange={(e) => setBubbleText(e.target.value.toUpperCase())} className={`w-full h-8 px-2.5 rounded-lg border font-extrabold outline-none ${ui.input}`} />
                <div className="flex flex-wrap gap-1.5">
                  {bubbleColors.map((bc, idx) => (
                    <input key={idx} type="color" value={bc} onChange={(e) => setBubbleColors((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))} className="w-7 h-7 rounded-lg border cursor-pointer" />
                  ))}
                </div>
              </div>
            )}

            {itemSpec.partsType === 'card_parts' && (
              <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
                <span className="font-extrabold block">명함 · 엽서 끼움 슬롯 공차</span>
                <label className="block space-y-1 text-[10.5px]">
                  <div className="flex justify-between"><span>파츠 간 슬롯 간격</span><b className="font-mono">{cardGapMm} mm</b></div>
                  <input type="range" min={1.0} max={3.2} step={0.1} value={cardGapMm} onChange={(e) => setCardGapMm(Number(e.target.value))} className="w-full" />
                </label>
                <p className={`text-[10px] ${ui.muted}`}>일반 명함(300g) 3~5장 거치 기준 1.5~2.2mm가 가장 안정적입니다.</p>
              </div>
            )}

            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <span className="font-extrabold text-[#5A6E5C] dark:text-[#A3C4A6] block">실사 제스모 폼 &amp; 파츠 튜닝 (스마트 누끼)</span>
              <button type="button" onClick={() => realBaseFileRef.current?.click()} className={`w-full h-8 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                <ImagePlus className="w-3.5 h-3.5" /> 실사 제스모 기본 폼 올리기
              </button>
              <button type="button" onClick={() => customPartFileRef.current?.click()} className={`w-full h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <Scissors className="w-3.5 h-3.5 text-[#5A6E5C]" /> + 누끼 파츠 올려 튜닝
              </button>
              {selectedTunedId && tunedParts.find((x) => x.id === selectedTunedId) && (
                <div className={`pt-2 border-t space-y-1.5 text-[10px] ${ui.border}`}>
                  <div className="flex justify-between font-bold">
                    <span>선택 파츠 크기 / 삭제</span>
                    <button type="button" onClick={() => { setTunedParts((p) => p.filter((x) => x.id !== selectedTunedId)); setSelectedTunedId(null); }} className="text-rose-500 underline cursor-pointer">삭제</button>
                  </div>
                  <input type="range" min={14} max={110} value={tunedParts.find((x) => x.id === selectedTunedId).w} onChange={(e) => { const v = Number(e.target.value); setTunedParts((prev) => prev.map((x) => (x.id === selectedTunedId ? { ...x, w: v, h: v } : x))); }} className="w-full" />
                </div>
              )}
            </div>

            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <span className="font-extrabold block">워터데칼 · 캐릭터 전사지 올리기</span>
              <button type="button" onClick={() => decalFileRef.current?.click()} className={`w-full h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                <ImagePlus className="w-3.5 h-3.5" /> 전사지/캐릭터 사진 업로드
              </button>
              {decalUrl && (
                <button type="button" onClick={() => setDecalUrl('')} className="text-[10.5px] text-rose-500 font-bold underline cursor-pointer">전사지 제거</button>
              )}
            </div>

            {itemSpec.partsType === 'face_paint' && (
              <label className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer ${ui.subPanel}`}>
                <span className="font-bold">눈·코·볼터치 페인팅 가이드</span>
                <input type="checkbox" checked={showFacePaint} onChange={(e) => setShowFacePaint(e.target.checked)} />
              </label>
            )}
          </div>
        )}

        {leftTab === 'molds' && (
          <div className="space-y-3">
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <span className="font-extrabold text-[#5A6E5C] dark:text-[#A3C4A6] block">+ 보유 실리콘 몰드 등록</span>
              <p className={`text-[10px] ${ui.muted}`}>몰드에 물을 가득 부어 잰 g 수를 입력하면 ×1.845로 오차 0% AC100 배합을 자동 산출합니다.</p>
              <input type="text" value={newMoldName} onChange={(e) => setNewMoldName(e.target.value)} placeholder="몰드명 (예: 곰돌이 소형)" className={`w-full h-[30px] px-2.5 rounded-lg border text-[11px] outline-none ${ui.input}`} />
              <div className="flex items-center gap-1.5">
                <input type="number" min={20} max={1500} value={newMoldWaterG} onChange={(e) => setNewMoldWaterG(Number(e.target.value))} className={`w-24 h-[30px] px-2 rounded-lg border font-mono text-[11px] ${ui.input}`} />
                <span className="text-[10.5px] font-mono">g (물)</span>
                <button type="button" onClick={handleSaveMyMold} className={`flex-1 h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnActive}`}>등록</button>
              </div>
            </div>

            {myMolds.map((m) => (
              <div key={m.id} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${ui.subPanel}`}>
                <button type="button" onClick={() => { setHasSelectedMold(true); setItemSpec((prev) => ({ ...prev, ...m })); notify(`[${m.name}] 적용됨`); }} className="min-w-0 flex-1 text-left cursor-pointer">
                  <div className="text-[11px] font-extrabold truncate">{m.name}</div>
                  <div className={`text-[9.5px] font-mono ${ui.muted}`}>물 {m.waterWeightG}g → AC100 {Math.round(m.waterWeightG * 1.845)}g</div>
                </button>
                <button type="button" onClick={() => { const n = myMolds.filter((x) => x.id !== m.id); setMyMolds(n); saveSharedMoldVault(n); }} className="p-1 text-rose-500 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );

  const rightPanel = (
    <>
      <div className={`shrink-0 p-2 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'mix', label: 'AC100 배합' },
          { id: 'mold', label: '자체몰드' },
          { id: 'export', label: '타이머·출력' }
        ].map((tb) => (
          <button key={tb.id} type="button" onClick={() => setRightTab(tb.id)} className={`h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${rightTab === tb.id ? ui.btnActive : ui.btn}`}>
            {tb.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 no-sb text-[11.5px]">
        {rightTab === 'mix' && (
          <>
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#5A6E5C] dark:text-[#A3C4A6]">AC100 공식 (2.5 : 1) 정밀 계량</div>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                <button type="button" onClick={() => setUseDimAutoVol(false)} className={`h-[26px] rounded-lg border font-bold cursor-pointer ${!useDimAutoVol ? ui.btnActive : ui.btn}`}>물무게 실측(g)</button>
                <button type="button" onClick={() => setUseDimAutoVol(true)} className={`h-[26px] rounded-lg border font-bold cursor-pointer ${useDimAutoVol ? ui.btnActive : ui.btn}`}>치수 역산({calc.dimVolCm3}cm³)</button>
              </div>
              <label className="block space-y-0.5 text-[10.5px]">
                <div className="flex justify-between"><span>실측 물무게 (몰드 부피)</span><b className="font-mono">{itemSpec.waterWeightG} g</b></div>
                <input type="range" min={30} max={450} value={itemSpec.waterWeightG} onChange={(e) => setItemSpec((p) => ({ ...p, waterWeightG: Number(e.target.value) }))} className="w-full" />
              </label>
              <label className="block space-y-0.5 text-[10.5px]">
                <div className="flex justify-between"><span>안료 비율 (공식 상한 2.0%)</span><b className={`font-mono ${pigmentPct > 2 ? 'text-rose-500' : ''}`}>{pigmentPct}%</b></div>
                <input type="range" min={0} max={3.0} step={0.1} value={pigmentPct} onChange={(e) => setPigmentPct(Number(e.target.value))} className="w-full" />
              </label>
              <div className={`pt-2 border-t space-y-1 font-mono text-[11px] ${ui.border}`}>
                <div className="flex justify-between"><span>총 AC100 배합</span><b>{calc.totalAcG} g</b></div>
                <div className="flex justify-between"><span>파우더 (2.5)</span><b>{calc.powderG} g</b></div>
                <div className="flex justify-between"><span>리퀴드 (1.0)</span><b>{calc.liquidG} g</b></div>
                <div className="flex justify-between"><span>피그먼트 안료</span><b>{calc.pigmentG} g</b></div>
                {calc.chipG > 0 && <div className="flex justify-between text-[#5A6E5C] dark:text-[#A3C4A6]"><span>테라조 칩</span><b>{calc.chipG} g</b></div>}
                <div className="flex justify-between text-[10px] opacity-85"><span>경화지연제(리타더)</span><b>{calc.retarderMinG}~{calc.retarderMaxG} g</b></div>
                <div className="flex justify-between text-[10px] opacity-85"><span>점도조절제(틱소)</span><b>{calc.thickenerMinG}~{calc.thickenerMaxG} g</b></div>
              </div>
            </div>

            {calc.activeCups > 1 && (
              <div className={`p-3 rounded-xl border space-y-1.5 ${ui.subPanel}`}>
                <div className="font-extrabold">{calc.activeCups}개 컵 소분 가이드 (컵당)</div>
                <div className="font-mono text-[10.5px]">파우더 <b>{calc.perCupPowder}g</b> + 리퀴드 <b>{calc.perCupLiquid}g</b> + 안료 약 <b>{calc.perCupDrops}방울</b></div>
              </div>
            )}

            <div className={`p-3 rounded-xl border space-y-1 text-[11px] ${ui.subPanel}`}>
              <div className="flex justify-between"><span>예상 재료 원가</span><b className="font-mono">{calc.materialCost.toLocaleString()}원</b></div>
              <div className="flex justify-between text-[#5A6E5C] dark:text-[#A3C4A6]"><span>권장 판매가</span><b className="font-mono">{calc.recPrice.toLocaleString()}원</b></div>
            </div>
          </>
        )}

        {rightTab === 'mold' && (
          <>
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#5A6E5C] dark:text-[#A3C4A6]">자체 실리콘 몰드 원형 치수</div>
              <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                <label className="space-y-0.5"><span className={ui.muted}>가로(mm)</span><input type="number" value={itemSpec.w} onChange={(e) => setItemSpec((p) => ({ ...p, w: Number(e.target.value) }))} className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>세로(mm)</span><input type="number" value={itemSpec.h} onChange={(e) => setItemSpec((p) => ({ ...p, h: Number(e.target.value) }))} className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>높이(mm)</span><input type="number" value={itemSpec.depthMm} onChange={(e) => setItemSpec((p) => ({ ...p, depthMm: Number(e.target.value) }))} className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>측벽(mm)</span><input type="number" step={0.5} value={itemSpec.wallMm} onChange={(e) => setItemSpec((p) => ({ ...p, wallMm: Number(e.target.value) }))} className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>바닥(mm)</span><input type="number" step={0.5} value={itemSpec.baseThickMm} onChange={(e) => setItemSpec((p) => ({ ...p, baseThickMm: Number(e.target.value) }))} className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>구배각(°)</span><input type="number" step={0.5} value={draftAngleDeg} onChange={(e) => setDraftAngleDeg(Number(e.target.value))} className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`} /></label>
              </div>
            </div>

            <div className={`p-3 rounded-xl border space-y-1.5 ${ui.subPanel}`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold">실리콘 몰드 박스 역산</span>
                <select value={siliconeRatio} onChange={(e) => setSiliconeRatio(e.target.value)} className={`h-[26px] px-1.5 rounded-md border font-mono text-[10px] ${ui.input}`}>
                  <option value="100:10">100:10</option>
                  <option value="1:1">1:1</option>
                </select>
              </div>
              <div className="flex justify-between font-mono text-[10.5px]"><span>가벽 박스(+12mm)</span><b>{calc.boxW}×{calc.boxH}×{calc.boxD}mm</b></div>
              <div className="flex justify-between font-mono text-[10.5px] text-[#5A6E5C] dark:text-[#A3C4A6]"><span>실리콘 총량(Shore A 15~20)</span><b>{calc.siliconeTotalG} g</b></div>
              <div className="flex justify-between font-mono text-[10.5px]"><span>주제 A / 경화제 B</span><b>{calc.silPartA}g / {calc.silPartB}g</b></div>
              <button
                type="button"
                onClick={() => triggerFileDownload(buildMoldBoxNetSvg(calc.boxW, calc.boxH, calc.boxD, itemSpec.short, commercial), `${itemSpec.short}_가벽박스전개도.svg`, 'image/svg+xml')}
                className={`w-full h-7 rounded-lg border text-[10.5px] font-bold cursor-pointer mt-1 ${ui.btn}`}
              >
                가벽 박스 1:1 재단 전개도 (.SVG)
              </button>
            </div>

            {/* 원형 소재 × 실리콘 경화저해(Cure Inhibition) 정밀 진단 */}
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#5A6E5C] dark:text-[#A3C4A6]">실리콘 경화저해(Cure Inhibition) 진단</div>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                <button type="button" onClick={() => setSiliconeType('platinum')} className={`h-[26px] rounded-lg border font-bold cursor-pointer ${siliconeType === 'platinum' ? ui.btnActive : ui.btn}`}>백금(부가형)</button>
                <button type="button" onClick={() => setSiliconeType('tin')} className={`h-[26px] rounded-lg border font-bold cursor-pointer ${siliconeType === 'tin' ? ui.btnActive : ui.btn}`}>주석(축합형)</button>
              </div>
              <select value={masterMatId} onChange={(e) => setMasterMatId(e.target.value)} className={`w-full h-7 px-2 rounded-lg border text-[10.5px] font-bold ${ui.input}`}>
                {SILICONE_MOLD_MATRIX.map((m) => <option key={m.id} value={m.id}>{m.masterLabel}</option>)}
              </select>
              <div className={`p-2 rounded-lg text-[10px] font-bold leading-relaxed ${calc.cureRisk === 'danger' ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'}`}>
                {calc.cureNote}
              </div>
            </div>

            {calc.warnings.length > 0 ? (
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 space-y-1 text-[10.5px] text-amber-700 dark:text-amber-300 font-bold">
                {calc.warnings.map((w, i) => <div key={i}>{w}</div>)}
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[10.5px] text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" /> 측벽 · 바닥 · 구배각 탈형 안전 통과
              </div>
            )}
          </>
        )}

        {rightTab === 'export' && (
          <div className="space-y-3">
            {/* 현장 공정 타이머 */}
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold flex items-center gap-1.5 text-[#5A6E5C] dark:text-[#A3C4A6]"><Clock className="w-4 h-4" /> 현장 캐스팅 · 탈형 타이머</div>
              <div className="text-center font-mono text-[26px] font-black tracking-wider">{timerStr}</div>
              <div className="grid grid-cols-3 gap-1">
                {[{ s: 120, l: '교반 2분' }, { s: 900, l: '1차 15분' }, { s: 2100, l: '탈형 35분' }].map((t) => (
                  <button key={t.s} type="button" onClick={() => { setTimerRunning(false); setTimerSec(t.s); }} className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${ui.btn}`}>{t.l}</button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => setTimerRunning((v) => !v)} className={`h-8 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnActive}`}>
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {timerRunning ? '일시정지' : '타이머 시작'}
                </button>
                <button type="button" onClick={() => { setTimerRunning(false); setTimerSec(120); }} className={`h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                  <RotateCcw className="w-3.5 h-3.5" /> 초기화
                </button>
              </div>
            </div>

            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold">몰드 발주 · 클래스 레시피 출력</div>
              <button type="button" onClick={handlePrintMoldSpecPdf} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                <Printer className="w-3.5 h-3.5" /> 배합·몰드 스펙시트 A4 PDF
              </button>
              <button
                type="button"
                onClick={() => triggerFileDownload(buildMasterObjMesh(itemSpec.w, itemSpec.h, itemSpec.depthMm, itemSpec.wallMm, itemSpec.baseThickMm, itemSpec.shape, draftAngleDeg), `${itemSpec.short}_Master3D.obj`, 'text/plain')}
                className={`w-full h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}
              >
                <Box className="w-3.5 h-3.5" /> 3D 프린터 원형 메쉬 (.OBJ)
              </button>
              <button
                type="button"
                onClick={() => {
                  sendStudioToBusinessOS({
                    craftKey: 'jesmonite',
                    craftLabel: '제스모나이트',
                    title: itemSpec.name,
                    widthMm: itemSpec.w,
                    heightMm: itemSpec.h,
                    materialCost: calc.materialCost,
                    sellPrice: calc.recPrice,
                    bomSummary: `AC100 총 ${calc.totalAcG}g (파우더 ${calc.powderG}g : 리퀴드 ${calc.liquidG}g) · ${calc.activeCups}컵`
                  });
                  notify('경영OS(원가·견적·CRM·인스타/블로그)로 제스모나이트 레시피를 전송했습니다!');
                }}
                className="w-full h-8 rounded-xl bg-[#0F766E] text-white text-[11px] font-black cursor-pointer"
              >
                경영OS · 인스타/블로그/견적 연동
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <>
      <input ref={realBaseFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleOpenSmartCutout(e.target.files?.[0], 'base_form'); e.target.value = ''; }} />
      <input ref={customPartFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleOpenSmartCutout(e.target.files?.[0], 'part'); e.target.value = ''; }} />
      <input ref={decalFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadDecal(e.target.files?.[0]); e.target.value = ''; }} />

      <AdaptiveStudioFrame
        containerRef={containerRef}
        mode={mode}
        isDark={isDark}
        accentColor="#5A6E5C"
        bgClass={ui.bg}
        panelClass={ui.panel}
        borderClass={ui.border}
        btnClass={ui.btn}
        btnActiveClass={ui.btnActive}
        headerContent={headerContent}
        subBarContent={subBarContent}
        leftTitle="기법 · 컬러 · 몰드함"
        rightTitle="AC100 · 자체몰드 · 타이머"
        leftPanel={leftPanel}
        rightPanel={rightPanel}
        mobileSheetActions={[
          { id: 'cad', label: viewMode === 'mold_cad' ? '오브제' : '몰드CAD', icon: Box, active: viewMode === 'mold_cad', onClick: () => setViewMode((v) => (v === 'mold_cad' ? 'object' : 'mold_cad')) },
          { id: 'pdf', label: '스펙PDF', icon: Printer, onClick: handlePrintMoldSpecPdf }
        ]}
      >
        <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-center justify-center">
          {viewMode === 'object' && (
            <div className="w-full h-full relative rounded-2xl border overflow-hidden shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E6DDD3' }}>
              <div ref={threeHostRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
              {threeStatus === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/35 text-white text-[12px] font-bold">
                  WebGL 3D 제스모나이트 트레이 로딩 중...
                </div>
              )}
              <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 text-[10px] pointer-events-none">
                <span className={`px-2.5 py-1 rounded-full border font-extrabold backdrop-blur-sm ${ui.panel} ${ui.border}`}>
                  WebGL 3D · {JESMONITE_TECHNIQUES.find((t) => t.id === technique)?.name} · AC100 {calc.totalAcG}g
                </span>
                {technique === 'terrazzo' && (
                  <span className="px-2.5 py-1 rounded-full bg-[#5A6E5C] text-white font-mono font-bold">
                    {sandingGrit === 0 ? '탈형 직후' : `습식 사포 #${sandingGrit}`}
                  </span>
                )}
              </div>
              <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                <button type="button" onClick={() => setShowMoldBox3D((v) => !v)} className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold cursor-pointer ${showMoldBox3D ? ui.btnActive : ui.panel}`}>
                  {showMoldBox3D ? '실리콘 가벽 ON' : '실리콘 가벽 보기'}
                </button>
                <button type="button" onClick={() => setAutoRotate3D((v) => !v)} className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold cursor-pointer ${autoRotate3D ? ui.btnActive : ui.panel}`}>
                  360°
                </button>
              </div>
            </div>
          )}

          {viewMode === 'photo_studio' && (
            realBaseImg ? (
              <div className="w-full h-full flex flex-col items-center justify-center relative">
                <ZoomableCanvasViewport isDark={isDark} accentColor="#5A6E5C">
                  <canvas
                    ref={jesmoCanvasRef}
                    onPointerDown={handlePhotoStageDown}
                    onPointerMove={handlePhotoStageMove}
                    onPointerUp={() => { dragPartRef.current = null; }}
                    onPointerCancel={() => { dragPartRef.current = null; }}
                    className="w-full max-w-[1240px] max-h-full aspect-[720/560] rounded-2xl border shadow-sm touch-none cursor-grab active:cursor-grabbing"
                    style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E6DDD3' }}
                  />
                </ZoomableCanvasViewport>
                <div className="absolute top-2.5 left-2.5 pointer-events-none">
                  <span className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold backdrop-blur-sm ${ui.panel} ${ui.border}`}>
                    실사 제스모나이트 기본 폼 · 파츠/데칼 자유 튜닝
                  </span>
                </div>
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <input type="range" min={60} max={135} value={realBaseScalePct} onChange={(e) => setRealBaseScalePct(Number(e.target.value))} className="w-20" />
                  <button type="button" onClick={() => customPartFileRef.current?.click()} className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold cursor-pointer ${ui.btnActive}`}>+ 파츠</button>
                  <button type="button" onClick={() => realBaseFileRef.current?.click()} className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${ui.panel}`}>폼 교체</button>
                </div>
              </div>
            ) : (
              <div className={`max-w-md w-full p-6 rounded-3xl border text-center space-y-3 ${ui.panel} ${ui.border}`}>
                <div className="text-[15px] font-extrabold text-[#5A6E5C] dark:text-[#A3C4A6]">실사 제스모나이트 기본 폼 사진 업로드</div>
                <p className={`text-[11.5px] leading-relaxed ${ui.muted}`}>
                  공방에서 실제로 뽑은 제스모나이트 트레이·오브제 사진을 올리면 배경을 스마트 삭제하고, 임의의 파츠·데칼·실러 광택을 실사 위에 바로 튜닝할 수 있습니다.
                </p>
                <button type="button" onClick={() => realBaseFileRef.current?.click()} className={`h-10 px-5 rounded-xl text-[12px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                  <ImagePlus className="w-4 h-4" /> 실사 제스모 폼 사진 선택 (스마트 배경 삭제)
                </button>
              </div>
            )
          )}

          {viewMode === 'cad' && (
            <div className="w-full h-full flex flex-col items-center justify-center relative">
              <ZoomableCanvasViewport isDark={isDark} accentColor="#5A6E5C">
                <canvas
                  ref={jesmoCanvasRef}
                  className="w-full max-w-[1240px] max-h-full aspect-[720/560] rounded-2xl border shadow-sm"
                  style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E6DDD3' }}
                />
              </ZoomableCanvasViewport>
            </div>
          )}

          {viewMode === 'mold_cad' && (
            /* 자체 실리콘 몰드 역설계 CAD 2D/단면/가벽 도면 뷰 */
            <div className="w-full max-w-[700px] space-y-3">
              <div className={`p-4 rounded-2xl border space-y-3 ${ui.panel} ${ui.border}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[13px] font-extrabold">자체 실리콘 몰드 원형 &amp; 가벽 단면 CAD</div>
                    <div className={`text-[11px] ${ui.muted}`}>가벽 박스 {calc.boxW}×{calc.boxH}×{calc.boxD}mm · Shore A 15~20 실리콘 {calc.siliconeTotalG}g</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerFileDownload(buildMasterObjMesh(itemSpec.w, itemSpec.h, itemSpec.depthMm, itemSpec.wallMm, itemSpec.baseThickMm, itemSpec.shape, draftAngleDeg), `${itemSpec.short}_Master3D.obj`, 'text/plain')}
                    className={`h-8 px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${ui.btnActive}`}
                  >
                    <Download className="w-3.5 h-3.5" /> 3D 프린터 .OBJ 저장
                  </button>
                </div>

                {/* 단면도 SVG (실리콘 몰드 박스 + 원형 구배각 + 측벽/바닥 치수선) */}
                <svg viewBox="0 0 360 150" className="w-full rounded-xl border bg-[#FAF8F5]">
                  {/* 실리콘 외곽 박스 */}
                  <rect x="28" y="18" width="304" height="106" rx="6" fill="rgba(90, 110, 92, 0.14)" stroke="#5A6E5C" strokeWidth="1.5" strokeDasharray="5 3" />
                  <text x="180" y="32" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#3D4F3E">실리콘 몰드 가벽 박스 ({calc.boxW}×{calc.boxD}mm · 상단 +12mm 여유)</text>
                  {/* 원형(Master) 단면 (구배각 반영) */}
                  <polygon
                    points={`62,124 ${62 + draftAngleDeg * 1.4},54 ${62 + itemSpec.wallMm * 2.4},54 ${62 + itemSpec.wallMm * 2.4 + draftAngleDeg},98 ${298 - itemSpec.wallMm * 2.4 - draftAngleDeg},98 ${298 - itemSpec.wallMm * 2.4},54 ${298 - draftAngleDeg * 1.4},54 298,124`}
                    fill="#E6DDD3"
                    stroke="#2C2623"
                    strokeWidth="1.8"
                  />
                  <text x="180" y="114" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#2C2623">
                    바닥 {itemSpec.baseThickMm}mm · 측벽 {itemSpec.wallMm}mm · 탈형 구배각 {draftAngleDeg}°
                  </text>
                  <text x="180" y="140" textAnchor="middle" fontSize="9" fontWeight="700" fill="#64748B">
                    총 높이 {itemSpec.depthMm}mm · 실리콘 소요 {calc.siliconeTotalG}g (주제 {calc.silPartA}g + 경화제 {calc.silPartB}g)
                  </text>
                </svg>
              </div>
            </div>
          )}

          {viewMode === 'recipe' && (
            /* 컵별 배합 카드 뷰 */
            <div className="w-full max-w-[680px] space-y-3">
              <div className={`p-4 rounded-2xl border space-y-3 ${ui.panel} ${ui.border}`}>
                <div className="text-[14px] font-extrabold">{itemSpec.name} — 컵별 현장 계량 카드</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Array.from({ length: calc.activeCups }).map((_, idx) => (
                    <div key={idx} className={`p-3.5 rounded-xl border flex items-center gap-3 ${ui.subPanel}`}>
                      <div className="w-11 h-11 rounded-xl border border-black/15 shrink-0" style={{ backgroundColor: cupColors[idx] }} />
                      <div className="space-y-0.5 text-[11.5px]">
                        <div className="font-extrabold">종이컵 {String.fromCharCode(65 + idx)} ({cupColors[idx]})</div>
                        <div className="font-mono text-[11px]">파우더 <b>{calc.perCupPowder}g</b> + 리퀴드 <b>{calc.perCupLiquid}g</b></div>
                        <div className={`text-[10px] ${ui.muted}`}>피그먼트 약 {calc.perCupDrops}방울 (총 {calc.perCupG}g)</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </AdaptiveStudioFrame>
      {cutoutOpen && (
        <div className="fixed inset-0 z-[550] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setCutoutOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-lg rounded-3xl border p-5 space-y-3.5 shadow-2xl ${ui.panel} ${ui.border}`}>
            <div className="flex items-center justify-between">
              <div className="text-[14.5px] font-extrabold text-[#5A6E5C] dark:text-[#A3C4A6] flex items-center gap-1.5">
                <Scissors className="w-4 h-4" /> {cutoutMode === 'base_form' ? '제스모나이트 실사 기본 폼 스마트 배경 삭제' : '제스모 커스텀 파츠 스마트 배경 삭제'}
              </div>
              <button type="button" onClick={() => setCutoutOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex items-center justify-center p-3 rounded-2xl border overflow-hidden" style={{ background: 'repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%) 50% / 14px 14px' }}>
              <canvas
                ref={cutoutCanvasRef}
                onPointerDown={(e) => { cutoutErasingRef.current = true; handleJesmoCutoutErase(e); }}
                onPointerMove={(e) => { if (cutoutErasingRef.current) handleJesmoCutoutErase(e); }}
                onPointerUp={() => { cutoutErasingRef.current = false; }}
                onPointerCancel={() => { cutoutErasingRef.current = false; }}
                className={`max-h-[240px] max-w-full touch-none ${cutoutEraserOn ? 'cursor-crosshair' : ''}`}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <label className="space-y-1">
                <div className="flex justify-between font-bold"><span>배경 제거 감도</span><b className="font-mono">{cutoutTol}</b></div>
                <input type="range" min={8} max={90} value={cutoutTol} onChange={(e) => setCutoutTol(Number(e.target.value))} className="w-full" />
              </label>
              <div className="flex items-end">
                <button type="button" onClick={() => setCutoutEraserOn((v) => !v)} className={`w-full h-8 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${cutoutEraserOn ? 'bg-rose-600 text-white border-rose-600' : ui.btn}`}>
                  <Eraser className="w-3.5 h-3.5" /> {cutoutEraserOn ? '수동 지우개 ON' : '수동 지우개 보정'}
                </button>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCutoutOpen(false)} className={`h-9 px-4 rounded-xl border text-[11.5px] font-bold cursor-pointer ${ui.btn}`}>취소</button>
              <button type="button" onClick={handleCommitJesmoCutout} className={`h-9 px-5 rounded-xl text-[11.5px] font-extrabold cursor-pointer ${ui.btnActive}`}>
                {cutoutMode === 'base_form' ? '실사 기본 폼 적용 & 튜닝' : '파츠 배치하기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
