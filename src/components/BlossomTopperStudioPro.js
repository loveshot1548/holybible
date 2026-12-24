// src/components/BlossomTopperStudioPro.js
// 블라썸토퍼 아틀리에 Pro v28.0 — 실루엣 스튜디오 비즈니스급 벡터 커널 + 글로벌 상용급 올인원 토퍼 스튜디오
// - 10대 토퍼 장르(케이크·용돈·쉐이커·여행·사진합성·마이크·머리끈/핀·꽃다발·스탠드·단체이름) & 5대 공법
// - 실행취소(Undo/Redo) · 내 토퍼 도안 보관함 저장/불러오기 · 1클릭 수평정렬/스택정렬
// - 모듈형 파츠 조합기 + 실루엣 SVG/DXF 양방향 호환 + 커스텀 색지/반짝이지 사진 업로드함
// - 4-Mode 프리뷰(완성 합체+광원/쉐이커 / Z축 분해도 / 커팅선 X-Ray / 건담 키트 30x30cm 매트 분리)
// - 종이 물리 검증(독립 섬·취약부·핀셋 미세파츠·무게중심) + 단체 30명 일괄생성 + Ctee 판매패키지·워터마크 시안
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  AlertTriangle,
  AlignCenterHorizontal,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Grid,
  MousePointer2,
  PenTool,
  Scissors,
  ImagePlus,
  Layers,
  Printer,
  RotateCcw,
  RotateCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
  X
} from 'lucide-react';
import {
  SILHOUETTE_CUT_PRESETS,
  TOPPER_GENRES,
  TOPPER_METHODS,
  PAPER_SIZE_PRESETS
} from './BlossomCraftSpecs';
import { useThreeViewport, snapStep, renderSdfSmoothWeldCanvas, extractSdfContourPolygons } from './BlossomThreeCore';
import { buildTopper3DScene, renderTopperPrecision2DCad } from './BlossomCraft3DBuilders';
import {
  PHOTOREAL_TOPPER_PARTS,
  getTopperPartThumbDataUrl,
  TOPPER_COMMERCIAL_PRESETS
} from './BlossomPhotorealAssets';
import { drawSilhouetteRegMarksCanvas, buildSilhouetteRegMarksSvg } from './BlossomPrecisionVectorKernel';
import {
  extractTopperBlueprintLayers,
  renderTopperBlueprintFlat2D,
  renderTopperAssemblyDiagram,
  renderTopperPopupExploded3D,
  renderTopperAngledStack3D,
  buildSingleLayerCutSvg,
  buildAllLayersSeparatedDxf
} from './BlossomTopperBlueprintEngine';
import { vectorizePhotoToTopperLayers } from './BlossomProCreativeEngine';
import { useCommercial, PlanLockPill, applyCommercialWatermarkToCanvas, buildSvgWatermarkGroup } from './BlossomCommercialCore';
import {
  slicePolygonByLine,
  computeAutoNesting300Mat,
  buildWeedingLinesForBounds,
  buildCurvedTextLayout,
  buildReplicateTransforms,
  buildSilhouetteBusinessMatSvg
} from './BlossomSilhouetteKernel';
import {
  AdaptiveStudioFrame,
  ZoomableCanvasViewport,
  safeStorage,
  triggerFileDownload,
  useAdaptiveStudioLayout
} from './BlossomStudioShell';

const CUSTOM_PAPER_STORAGE_KEY = 'blossom_topper_custom_papers_v15';
const CUSTOM_PARTS_STORAGE_KEY = 'blossom_topper_custom_parts_v15';
const SAVED_TOPPERS_KEY = 'blossom_topper_saved_projects_v15';

function uid(prefix = 'tp') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const BUILTIN_TOPPER_PARTS = PHOTOREAL_TOPPER_PARTS;

function createBlankTopperDoc(genreId = 'cake', paperW = 210, paperH = 297) {
  const gMeta = TOPPER_GENRES.find((g) => g.id === genreId) || TOPPER_GENRES[0];
  return {
    id: uid('proj'),
    title: `새 ${gMeta.short} 토퍼 도안`,
    genre: genreId,
    method: genreId === 'shaker' ? 'shaker_3d' : genreId === 'photo' ? 'print_cut' : 'layered',
    boardW: paperW || gMeta.w || 210,
    boardH: paperH || gMeta.h || 297,
    baseColor: '#1B1A19',
    basePaperId: 'paper_black_350',
    baseOffsetMm: 4.5,
    foamMm: genreId === 'shaker' ? 2.0 : 1.5,
    stickType: genreId === 'mic' || genreId === 'hairpin' || genreId === 'stand' ? 'none' : genreId === 'money' ? 'acrylic_double' : genreId === 'travel' ? 'hand_grip' : 'acrylic_single',
    stickLenMm: genreId === 'bouquet' ? 250 : 150,
    includeBackCover: true,
    cakeSize: 'size1',
    moneyHoleCount: 5,
    moneyHoleDiaMm: 16,
    moneySlotMode: 'arch_holes',
    shakerWallMm: 7,
    micDiaMm: 38,
    batchNamesText: '',
    parts: []
  };
}

function getPolyBounds(nodes = []) {
  if (!nodes || nodes.length === 0) return { x: 0, y: 0, w: 30, h: 30 };
  const xs = nodes.map((n) => Number(n.x) || 0);
  const ys = nodes.map((n) => Number(n.y) || 0);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {
    x: Number(minX.toFixed(1)),
    y: Number(minY.toFixed(1)),
    w: Number(Math.max(8, Math.max(...xs) - minX).toFixed(1)),
    h: Number(Math.max(8, Math.max(...ys) - minY).toFixed(1))
  };
}

function getPartBounds(p) {
  if (p.kind === 'poly' && p.nodes?.length >= 3) {
    return getPolyBounds(p.nodes);
  }
  if (p.kind === 'text') {
    const str = String(p.text || '문구');
    const fs = Number(p.fontSize) || 18;
    const sp = Number(p.letterSpacing) || 0;
    const estW = Math.max(24, str.length * (fs * 0.88 + sp));
    const curveLift = Math.abs(Number(p.curveDeg) || 0) >= 8 ? fs * 0.35 : 0;
    const estH = fs * 1.25 + curveLift;
    return { x: p.x - estW / 2, y: p.y - estH * 0.78, w: estW, h: estH };
  }
  return { x: Number(p.x) || 0, y: Number(p.y) || 0, w: Number(p.w) || 40, h: Number(p.h) || 40 };
}

function partToPolygonNodes(p) {
  if (p.kind === 'poly' && p.nodes?.length >= 3) {
    return p.nodes.map((n) => ({ x: Number(n.x), y: Number(n.y) }));
  }
  const b = getPartBounds(p);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const rad = ((Number(p.rot) || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const raw = [
    { x: b.x, y: b.y },
    { x: b.x + b.w * 0.5, y: b.y },
    { x: b.x + b.w, y: b.y },
    { x: b.x + b.w, y: b.y + b.h * 0.5 },
    { x: b.x + b.w, y: b.y + b.h },
    { x: b.x + b.w * 0.5, y: b.y + b.h },
    { x: b.x, y: b.y + b.h },
    { x: b.x, y: b.y + b.h * 0.5 }
  ];
  if (!rad) return raw;
  return raw.map((pt) => {
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    return {
      x: Number((cx + dx * cos - dy * sin).toFixed(2)),
      y: Number((cy + dx * sin + dy * cos).toFixed(2))
    };
  });
}

function generateMoneyHoles(doc) {
  const count = Math.max(3, Math.min(10, Number(doc.moneyHoleCount) || 5));
  const dia = Number(doc.moneyHoleDiaMm) || 16;
  const r = dia / 2;
  const holes = [];
  const cyBase = doc.boardH - 26;
  const span = Math.min(doc.boardW - 34, (count - 1) * Math.max(dia + 8, 24));
  const startX = doc.boardW / 2 - span / 2;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = startX + t * span;
    const archLift = doc.moneySlotMode === 'arch_holes' ? Math.sin(t * Math.PI) * 10 : 0;
    holes.push({ cx: Number(x.toFixed(1)), cy: Number((cyBase - archLift).toFixed(1)), r });
  }
  return holes;
}


// 진짜 통합 용접(Weld) 외곽선 벡터 폴리곤 추출기 (겹친 사각형 대신 실루엣 카메오 단일 커팅선 생성!)
function computeTrueWeldedBasePolygons(doc) {
  if (!doc || !doc.parts || doc.parts.length === 0 || typeof document === 'undefined') return [];
  const scale = 2.5;
  const pad = Math.max(2, Number(doc.baseOffsetMm) || 4.5);
  const offX = pad * scale + 16;
  const offY = pad * scale + 16;
  const cw = Math.ceil(doc.boardW * scale + offX * 2);
  const ch = Math.ceil(doc.boardH * scale + offY * 2);
  const src = document.createElement('canvas');
  src.width = cw;
  src.height = ch;
  const sctx = src.getContext('2d');
  sctx.save();
  sctx.translate(offX, offY);
  doc.parts.forEach((p) => {
    sctx.save();
    if (p.kind === 'text') {
      const fs = (Number(p.fontSize) || 18) * scale;
      sctx.font = `900 ${fs}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.fillStyle = '#000000';
      sctx.strokeStyle = '#000000';
      sctx.lineWidth = Math.max(2, scale * 1.4);
      sctx.lineJoin = 'round';
      const curveDeg = Number(p.curveDeg) || 0;
      const letterSp = Number(p.letterSpacing) || 0;
      if (Math.abs(curveDeg) >= 4 || Math.abs(letterSp) >= 0.2) {
        const glyphs = buildCurvedTextLayout(p.text || '', p.x, p.y - (Number(p.fontSize) || 18) * 0.22, curveDeg, Number(p.fontSize) || 18, letterSp);
        glyphs.forEach((g) => {
          sctx.save();
          sctx.translate(g.x * scale, g.y * scale);
          sctx.rotate((((p.rot || 0) + g.rotDeg) * Math.PI) / 180);
          sctx.strokeText(g.ch, 0, 0);
          sctx.fillText(g.ch, 0, 0);
          sctx.restore();
        });
      } else {
        const tx = p.x * scale;
        const ty = (p.y - (Number(p.fontSize) || 18) * 0.22) * scale;
        sctx.translate(tx, ty);
        if (p.rot) sctx.rotate((p.rot * Math.PI) / 180);
        sctx.strokeText(p.text || '', 0, 0);
        sctx.fillText(p.text || '', 0, 0);
      }
    } else if (p.kind === 'poly' && p.nodes?.length >= 3) {
      sctx.beginPath();
      p.nodes.forEach((pt, idx) => {
        if (idx === 0) sctx.moveTo(pt.x * scale, pt.y * scale);
        else sctx.lineTo(pt.x * scale, pt.y * scale);
      });
      sctx.closePath();
      sctx.fillStyle = '#000000';
      sctx.fill();
    } else if (p.kind === 'shape' && p.path) {
      const x = p.x * scale, y = p.y * scale, w = p.w * scale, h = p.h * scale;
      sctx.translate(x + w / 2, y + h / 2);
      if (p.rot) sctx.rotate((p.rot * Math.PI) / 180);
      sctx.translate(-w / 2, -h / 2);
      sctx.scale(w / 60, h / 60);
      sctx.fillStyle = '#000000';
      sctx.fill(new Path2D(p.path));
    } else {
      const b = getPartBounds(p);
      sctx.fillStyle = '#000000';
      sctx.beginPath();
      sctx.roundRect(b.x * scale, b.y * scale, b.w * scale, b.h * scale, 6);
      sctx.fill();
    }
    sctx.restore();
  });
  sctx.restore();
  const sdfC = renderSdfSmoothWeldCanvas(src, Math.max(4, pad * scale), '#000000', false);
  return extractSdfContourPolygons(sdfC, doc.boardW, doc.boardH, offX, offY, scale);
}

// 단체 이름 30종 일괄 300×300mm 실루엣 카메오 매트 SVG 생성기
function buildBatchNamesMatSvg(doc, names) {
  const list = (names || []).slice(0, 30);
  const cols = 3;
  const cellW = 94;
  const cellH = 34;
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rows = [];
  list.forEach((nm, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = 10 + col * cellW + cellW / 2;
    const cy = 10 + row * cellH + cellH / 2;
    rows.push(`  <g id="batch_${idx + 1}_${esc(nm)}">`);
    rows.push(`    <rect x="${(cx - 42).toFixed(1)}" y="${(cy - 13).toFixed(1)}" width="84" height="26" rx="10" fill="none" stroke="#DC2626" stroke-width="0.4" />`);
    rows.push(`    <text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="900" font-family="'Pretendard', sans-serif" fill="#18181B" stroke="#2563EB" stroke-width="0.25">${esc(nm)}</text>`);
    rows.push(`  </g>`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="300mm" height="300mm" viewBox="0 0 300 300">
  <rect x="0" y="0" width="300" height="300" fill="none" stroke="#CBD5E1" stroke-width="0.4" />
${rows.join('\n')}
</svg>`;
}

function buildTopperExportSvg(doc, papersMap, options = {}) {
  const { mirrorForBackCut = false, cutLinesOnly = false, activeSheetPaperId = null, commercialState = null, showWeedingLines = false, regMarksOn = false } = options;
  const bw = doc.boardW;
  const bh = doc.boardH;
  const visibleParts = activeSheetPaperId ? doc.parts.filter((p) => p.paperId === activeSheetPaperId) : doc.parts;
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let layersXml = '';

  if (!activeSheetPaperId || activeSheetPaperId === doc.basePaperId) {
    layersXml += `  <g id="01_BASE_${esc(doc.basePaperId)}" stroke="#C84B31" stroke-width="${cutLinesOnly ? 0.35 : 0.6}" fill="${cutLinesOnly ? 'none' : doc.baseColor}">\n`;
    const weldedLoops = computeTrueWeldedBasePolygons(doc);
    if (weldedLoops.length > 0) {
      weldedLoops.forEach((loop, li) => {
        const dStr = loop.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ') + ' Z';
        layersXml += `    <path id="welded_base_${li + 1}" d="${dStr}" />\n`;
      });
    } else {
      doc.parts.forEach((p) => {
        const b = getPartBounds(p);
        const pad = doc.baseOffsetMm || 4.5;
        layersXml += `    <rect x="${(b.x - pad).toFixed(2)}" y="${(b.y - pad).toFixed(2)}" width="${(b.w + pad * 2).toFixed(2)}" height="${(b.h + pad * 2).toFixed(2)}" rx="${(pad * 1.4).toFixed(2)}" />\n`;
      });
    }
    if (doc.genre === 'money') {
      generateMoneyHoles(doc).forEach((h, idx) => {
        layersXml += `    <circle id="money_hole_${idx + 1}" cx="${h.cx}" cy="${h.cy}" r="${h.r}" fill="#FFFFFF" stroke="#7C3AED" stroke-width="0.35" />\n`;
      });
    }
    if (doc.genre === 'mic') {
      const collarLen = Number(((doc.micDiaMm || 38) * Math.PI + 16).toFixed(1));
      layersXml += `    <rect id="mic_collar" x="${((bw - Math.min(bw - 8, collarLen)) / 2).toFixed(1)}" y="${(bh - 30).toFixed(1)}" width="${Math.min(bw - 8, collarLen)}" height="24" rx="4" fill="${cutLinesOnly ? 'none' : doc.baseColor}" stroke="#C84B31" stroke-width="0.35" />\n`;
    }
    layersXml += `  </g>\n`;
  }

  const byPaper = {};
  visibleParts.forEach((p) => {
    const key = p.paperId || 'paper_mermaid_210';
    if (!byPaper[key]) byPaper[key] = [];
    byPaper[key].push(p);
  });

  Object.entries(byPaper).forEach(([paperId, plist], idx) => {
    const pSpec = papersMap[paperId] || { name: paperId, color: '#888' };
    layersXml += `  <g id="${String(idx + 2).padStart(2, '0')}_${esc(pSpec.name.replace(/\s+/g, '_'))}">\n`;
    plist.forEach((p) => {
      const fill = cutLinesOnly ? 'none' : (p.color || pSpec.color || '#FFFFFF');
      const stroke = cutLinesOnly ? '#2563EB' : '#111111';
      if (p.kind === 'text') {
        const curveDeg = Number(p.curveDeg) || 0;
        const letterSp = Number(p.letterSpacing) || 0;
        if (Math.abs(curveDeg) >= 4 || Math.abs(letterSp) >= 0.2) {
          const glyphs = buildCurvedTextLayout(p.text || '', p.x, p.y, curveDeg, Number(p.fontSize) || 18, letterSp);
          layersXml += `    <g id="curved_${esc(p.id)}">\n`;
          glyphs.forEach((g) => {
            layersXml += `      <text transform="translate(${g.x} ${g.y}) rotate(${((p.rot || 0) + g.rotDeg).toFixed(1)})" text-anchor="middle" font-size="${p.fontSize}" font-weight="${p.fontWeight || 900}" font-family="'Jua', 'Pretendard', sans-serif" fill="${fill}" stroke="${stroke}" stroke-width="${cutLinesOnly ? 0.3 : 0.25}">${esc(g.ch)}</text>\n`;
          });
          layersXml += `    </g>\n`;
        } else {
          layersXml += `    <text x="${p.x}" y="${p.y}" text-anchor="middle" font-size="${p.fontSize}" font-weight="${p.fontWeight || 900}" font-family="'Jua', 'Pretendard', sans-serif" fill="${fill}" stroke="${stroke}" stroke-width="${cutLinesOnly ? 0.3 : 0.25}">${esc(p.text)}</text>\n`;
        }
      } else if (p.kind === 'poly' && p.nodes?.length >= 3) {
        const dStr = p.nodes.map((pt, ni) => `${ni === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ') + ' Z';
        layersXml += `    <path d="${dStr}" fill="${fill}" stroke="${stroke}" stroke-width="${cutLinesOnly ? 0.35 : 0.4}" />\n`;
      } else if (p.kind === 'shape' && p.path) {
        const sx = (p.w / 60).toFixed(3);
        const sy = (p.h / 60).toFixed(3);
        layersXml += `    <path d="${p.path}" transform="translate(${p.x} ${p.y}) rotate(${p.rot || 0} ${p.w / 2} ${p.h / 2}) scale(${sx} ${sy})" fill="${fill}" stroke="${stroke}" stroke-width="${cutLinesOnly ? 0.35 : 0.4}" />\n`;
      }
    });
    layersXml += `  </g>\n`;
  });

  if (showWeedingLines && visibleParts.length > 0) {
    const wd = buildWeedingLinesForBounds(visibleParts.map((p) => getPartBounds(p)), 3);
    if (wd.box) {
      layersXml += `  <g id="WEEDING_LINES" stroke="#16A34A" stroke-width="0.25" stroke-dasharray="2 1.5" fill="none">\n`;
      layersXml += `    <rect x="${wd.box.x}" y="${wd.box.y}" width="${wd.box.w}" height="${wd.box.h}" />\n`;
      wd.lines.forEach((l) => {
        layersXml += `    <line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" />\n`;
      });
      layersXml += `  </g>\n`;
    }
  }

  if (regMarksOn || doc.method === 'print_cut' || doc.genre === 'photo') {
    layersXml += `  <g id="REGISTRATION_MARKS" fill="#000000" stroke="#000000" stroke-width="0.6">\n`;
    layersXml += `    <rect x="6" y="6" width="5" height="5" />\n`;
    layersXml += `    <path d="M ${bw - 16} 6 L ${bw - 6} 6 L ${bw - 6} 16" fill="none" />\n`;
    layersXml += `    <path d="M 6 ${bh - 16} L 6 ${bh - 6} L 16 ${bh - 6}" fill="none" />\n`;
    layersXml += `  </g>\n`;
  }

  const transformOpen = mirrorForBackCut ? `<g transform="translate(${bw} 0) scale(-1 1)">\n` : '';
  const transformClose = mirrorForBackCut ? `</g>\n` : '';
  const wmXml = buildSvgWatermarkGroup(bw, bh, commercialState);
  const regXml = opts.includeRegMarks ? buildSilhouetteRegMarksSvg(bw, bh, 8) : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${bw}mm" height="${bh}mm" viewBox="0 0 ${bw} ${bh}">\n${transformOpen}${layersXml}${transformClose}${regXml}${wmXml}</svg>`;
}

function buildTopperSilhouetteDxf(doc, papersMap) {
  const lines = [
    '0', 'SECTION', '2', 'HEADER',
    '9', '$INSUNITS', '70', '4',
    '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES'
  ];
  const bh = doc.boardH;
  const addPolyRect = (x, y, w, h, layer, colorIdx) => {
    const pts = [[x, bh - y], [x + w, bh - y], [x + w, bh - (y + h)], [x, bh - (y + h)]];
    lines.push('0', 'POLYLINE', '8', layer, '62', String(colorIdx), '66', '1', '70', '1');
    pts.forEach(([px, py]) => {
      lines.push('0', 'VERTEX', '8', layer, '10', px.toFixed(3), '20', py.toFixed(3));
    });
    lines.push('0', 'SEQEND');
  };
  const addCircle = (cx, cy, r, layer, colorIdx) => {
    lines.push('0', 'CIRCLE', '8', layer, '62', String(colorIdx), '10', cx.toFixed(3), '20', (bh - cy).toFixed(3), '40', r.toFixed(3));
  };

  const weldedLoops = computeTrueWeldedBasePolygons(doc);
  if (weldedLoops.length > 0) {
    weldedLoops.forEach((loop) => {
      lines.push('0', 'POLYLINE', '8', '01_BASE_WELDED_CUT', '62', '1', '66', '1', '70', '1');
      loop.forEach((pt) => {
        lines.push('0', 'VERTEX', '8', '01_BASE_WELDED_CUT', '10', pt.x.toFixed(3), '20', (bh - pt.y).toFixed(3));
      });
      lines.push('0', 'SEQEND');
    });
  } else {
    const pad = doc.baseOffsetMm || 4.5;
    doc.parts.forEach((p) => {
      const b = getPartBounds(p);
      addPolyRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2, '01_BASE_CUT', 1);
    });
  }
  if (doc.genre === 'money') {
    generateMoneyHoles(doc).forEach((h) => addCircle(h.cx, h.cy, h.r, '02_MONEY_HOLES', 6));
  }
  const paperIds = Array.from(new Set(doc.parts.map((p) => p.paperId)));
  doc.parts.forEach((p) => {
    const pIdx = paperIds.indexOf(p.paperId);
    const pName = (papersMap[p.paperId]?.name || p.paperId).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 14) || `SHEET_${pIdx + 1}`;
    const layer = `S${pIdx + 1}_${pName}`;
    const colIdx = ((pIdx % 5) + 2);
    if (p.kind === 'poly' && p.nodes?.length >= 3) {
      lines.push('0', 'POLYLINE', '8', layer, '62', String(colIdx), '66', '1', '70', '1');
      p.nodes.forEach((pt) => {
        lines.push('0', 'VERTEX', '8', layer, '10', Number(pt.x).toFixed(3), '20', (bh - Number(pt.y)).toFixed(3));
      });
      lines.push('0', 'SEQEND');
    } else {
      const b = getPartBounds(p);
      addPolyRect(b.x, b.y, b.w, b.h, layer, colIdx);
    }
  });

  lines.push('0', 'ENDSEC', '0', 'EOF');
  return lines.join('\n');
}

export default function BlossomTopperStudioPro({ isDark = false, onNotify, logoDataUrl = '' }) {
  const { containerRef, mode } = useAdaptiveStudioLayout();
  const commercial = useCommercial();
  const [doc, setDoc] = useState(() => createBlankTopperDoc('cake'));
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [savedProjects, setSavedProjects] = useState(() => safeStorage.load(SAVED_TOPPERS_KEY, []));

  const [viewMode, setViewMode] = useState('cad'); // 첫 화면: 2D 정밀 CAD 빈 화면 | '3d' | 'xray' | 'gundam'
  const [explodePct, setExplodePct] = useState(18);
  const [autoRotate3D, setAutoRotate3D] = useState(false);
  const threeHostRef = useRef(null);
  const [selectedPartId, setSelectedPartId] = useState(null);
  const [leftTab, setLeftTab] = useState('parts'); // 'parts' | 'papers' | 'batch' | 'vault'
  const [rightTab, setRightTab] = useState('props'); // 'props' | 'physics' | 'export'
  const [shimmerAngle, setShimmerAngle] = useState(35);
  const [shakerSeed, setShakerSeed] = useState(1);
  const [showStick, setShowStick] = useState(true);
  const [showContextBg, setShowContextBg] = useState(true);
  const [mirrorBackCut, setMirrorBackCut] = useState(true);
  const [partCatFilter, setPartCatFilter] = useState('전체');
  const [cadTool, setCadTool] = useState('select'); // 'select' | 'knife' | 'sketch'
  const [knifeDraft, setKnifeDraft] = useState(null);
  const [sketchDraft, setSketchDraft] = useState([]);
  const [showWeedingLines, setShowWeedingLines] = useState(false);
  const [showRegMarks, setShowRegMarks] = useState(false);
  const [bpMode, setBpMode] = useState('flat2d'); // 'flat2d' | 'assembly' | 'popup3d' | 'stack3d'
  const [bpDepthPx, setBpDepthPx] = useState(11);
  const [bpHighlightLayerId, setBpHighlightLayerId] = useState(null);
  const blueprintCanvasRef = useRef(null);
  const [regMarksOn, setRegMarksOn] = useState(false);
  const [nestGapMm, setNestGapMm] = useState(4);

  const [customPapers, setCustomPapers] = useState(() => safeStorage.load(CUSTOM_PAPER_STORAGE_KEY, []));
  const [newPaperName, setNewPaperName] = useState('');
  const [newPaperFinish, setNewPaperFinish] = useState('glitter');
  const [newPaperBlade, setNewPaperBlade] = useState(6);
  const [newPaperForce] = useState(31);
  const [newPaperMirror, setNewPaperMirror] = useState(true);
  const [newPaperPhoto, setNewPaperPhoto] = useState('');
  const [newPaperColor, setNewPaperColor] = useState('#E5B887');
  const [customParts, setCustomParts] = useState(() => safeStorage.load(CUSTOM_PARTS_STORAGE_KEY, []));

  const paperFileRef = useRef(null);
  const importSvgRef = useRef(null);
  const photoPartRef = useRef(null);
  const photoToTopperRef = useRef(null);
  const [layerizeOpen, setLayerizeOpen] = useState(false);
  const [layerizeRawImg, setLayerizeRawImg] = useState(null);
  const [layerizeCount, setLayerizeCount] = useState(3);
  const [layerizeTol, setLayerizeTol] = useState(38);
  const [layerizeResult, setLayerizeResult] = useState({ cutoutUrl: '', layers: [] });
  const [layerizeBusy, setLayerizeBusy] = useState(false);
  const mainCanvasRef = useRef(null);
  const imgCacheRef = useRef({});
  const [imgCacheTick, setImgCacheTick] = useState(0);
  const draggingRef = useRef(null);

  const notify = useCallback((msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  }, [onNotify]);

  const commitDoc = useCallback((updater, recordUndo = true) => {
    setDoc((prev) => {
      if (recordUndo) {
        setUndoStack((u) => [prev, ...u.slice(0, 24)]);
        setRedoStack([]);
      }
      return typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
    });
  }, []);

  const handleUndo = () => {
    if (!undoStack.length) return;
    const [prev, ...rest] = undoStack;
    setRedoStack((r) => [doc, ...r.slice(0, 24)]);
    setUndoStack(rest);
    setDoc(prev);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const [next, ...rest] = redoStack;
    setUndoStack((u) => [doc, ...u.slice(0, 24)]);
    setRedoStack(rest);
    setDoc(next);
  };

  const handleSaveToVault = () => {
    const stamped = { ...doc, id: doc.id || uid('proj'), savedAt: new Date().toISOString() };
    const next = [stamped, ...savedProjects.filter((x) => x.id !== stamped.id)].slice(0, 20);
    setSavedProjects(next);
    safeStorage.save(SAVED_TOPPERS_KEY, next);
    notify(`[${stamped.title}] 도안이 토퍼 보관함에 저장되었습니다.`);
  };

  const allPapers = useMemo(() => [...SILHOUETTE_CUT_PRESETS, ...customPapers], [customPapers]);
  const papersMap = useMemo(() => {
    const m = {};
    allPapers.forEach((p) => { m[p.id] = p; });
    return m;
  }, [allPapers]);

  const selectedPart = useMemo(
    () => doc.parts.find((p) => p.id === selectedPartId) || doc.parts[0] || null,
    [doc.parts, selectedPartId]
  );

  const blueprintLayers = useMemo(() => extractTopperBlueprintLayers(doc, papersMap), [doc, papersMap]);

  useEffect(() => {
    if (viewMode !== 'blueprint' || !blueprintCanvasRef.current) return;
    const c = blueprintCanvasRef.current;
    const imgCache = imgCacheRef.current;
    if (bpMode === 'flat2d') {
      renderTopperBlueprintFlat2D(c, doc, papersMap, { isDark, highlightLayerId: bpHighlightLayerId, imgCache });
    } else if (bpMode === 'assembly') {
      renderTopperAssemblyDiagram(c, doc, papersMap, { isDark, imgCache });
    } else if (bpMode === 'popup3d') {
      renderTopperPopupExploded3D(c, doc, papersMap, { depthPx: bpDepthPx, imgCache });
    } else {
      renderTopperAngledStack3D(c, doc, papersMap, { stackLift: bpDepthPx, imgCache });
    }
    applyCommercialWatermarkToCanvas(c.getContext('2d'), c.width, c.height, commercial);
  }, [viewMode, bpMode, bpDepthPx, bpHighlightLayerId, doc, papersMap, isDark, commercial, imgCacheTick]);

  const handleDownloadBlueprintPng = () => {
    const c = blueprintCanvasRef.current;
    if (!c) return;
    c.toBlob((blob) => {
      if (blob) triggerFileDownload(blob, `${(doc.title || 'topper').replace(/\s+/g, '_')}_평면도_${bpMode}.png`, 'image/png');
      notify('평면도 분리 레이아웃 PNG 저장 완료!');
    }, 'image/png');
  };

  const handlePrintBlueprintA4 = () => {
    const c = blueprintCanvasRef.current;
    if (!c) return;
    const url = c.toDataURL('image/png');
    const w = window.open('', '_blank', 'width=880,height=1100');
    if (!w) return notify('팝업 차단을 해제해 주세요.');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${doc.title} 평면도 분리 설계도</title>
      <style>@page{size:A4 portrait;margin:6mm;}body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff;}img{max-width:100%;max-height:282mm;object-fit:contain;}</style>
    </head><body><img src="${url}"/><script>window.onload=()=>setTimeout(()=>window.print(),250);</script></body></html>`);
    w.document.close();
  };

  const gundamSheets = useMemo(() => {
    const groups = [];
    const baseSpec = papersMap[doc.basePaperId] || SILHOUETTE_CUT_PRESETS[0];
    const baseItems = [{ id: 'base_master', code: 'A-1', name: '통합 베이스 외곽 (Weld)', w: Math.round(doc.boardW - 12), h: Math.round(doc.boardH - 12), applyMode: 'base' }];
    if (doc.includeBackCover) {
      baseItems.push({ id: 'base_back', code: 'A-2', name: '뒷면 막대 마감지 (좌우반전)', w: Math.round(doc.boardW - 12), h: Math.round(doc.boardH - 12), applyMode: 'mirror' });
    }
    groups.push({ sheetCode: 'A', paper: baseSpec, color: doc.baseColor, isBase: true, items: baseItems });

    if (doc.genre === 'shaker' || doc.method === 'shaker_3d') {
      groups.push({
        sheetCode: 'SH-1',
        paper: papersMap.foam_eva_2mm || SILHOUETTE_CUT_PRESETS[SILHOUETTE_CUT_PRESETS.length - 1],
        color: '#FFFDF7',
        items: [{ id: 'sh_foam', code: 'SH-1', name: `EVA 폼 벽면 링 (${doc.shakerWallMm || 7}mm)`, w: 100, h: 94, applyMode: 'manual' }]
      });
      groups.push({
        sheetCode: 'SH-2',
        paper: papersMap.paper_ohp || SILHOUETTE_CUT_PRESETS[SILHOUETTE_CUT_PRESETS.length - 2],
        color: '#E0F2FE',
        items: [{ id: 'sh_ohp', code: 'SH-2', name: '아세테이트/OHP 투명창 (-2mm 여유)', w: 96, h: 90, applyMode: 'manual' }]
      });
    }

    const byPaper = {};
    doc.parts.forEach((p) => {
      const k = p.paperId || 'paper_mermaid_210';
      if (!byPaper[k]) byPaper[k] = [];
      byPaper[k].push(p);
    });
    const letters = 'BCDEFGHIJKLMN';
    Object.entries(byPaper).forEach(([pid, plist], idx) => {
      const code = letters[idx] || `S${idx + 1}`;
      const pSpec = papersMap[pid] || SILHOUETTE_CUT_PRESETS[2];
      groups.push({
        sheetCode: code,
        paper: pSpec,
        color: plist[0]?.color || pSpec.color,
        items: plist.map((p, i) => {
          const b = getPartBounds(p);
          return {
            id: p.id,
            code: `${code}-${i + 1}`,
            name: p.kind === 'text' ? `글자 "${p.text}"` : p.name,
            w: Math.round(b.w),
            h: Math.round(b.h),
            applyMode: p.applyMode || (pSpec.transferSheet ? 'transfer' : (b.w <= 20 || b.h <= 20 ? 'tweezer' : 'manual')),
            part: p
          };
        })
      });
    });
    return groups;
  }, [doc, papersMap]);

  const physicsReport = useMemo(() => {
    const warnings = [];
    const boundsList = doc.parts.map((p) => ({ p, b: getPartBounds(p) }));
    const microParts = [];
    let sumX = 0;
    let totalArea = 0;

    boundsList.forEach(({ p, b }) => {
      const area = Math.max(10, b.w * b.h);
      sumX += (b.x + b.w / 2) * area;
      totalArea += area;
      if (Math.min(b.w, b.h) <= 18 && p.kind !== 'text') microParts.push(p.name);
      if (p.kind === 'text' && (p.fontSize || 18) < 11) {
        warnings.push({ level: 'warn', text: `글자 "${p.text}" 크기(${p.fontSize}mm)가 얇아 커팅 뜯김 위험 (12mm 이상 권장)` });
      }
    });

    const pad = Number(doc.baseOffsetMm) || 4.5;
    if (boundsList.length >= 2) {
      boundsList.forEach(({ p, b }, i) => {
        const touchesOther = boundsList.some(({ b: o }, j) => {
          if (i === j) return false;
          return !(b.x + b.w + pad * 2 < o.x || o.x + o.w + pad * 2 < b.x || b.y + b.h + pad * 2 < o.y || o.y + o.h + pad * 2 < b.y);
        });
        if (!touchesOther) {
          warnings.push({ level: 'error', text: `[독립 섬 감지] "${p.name || p.text}"가 베이스에서 떨어져 있습니다 — 오프셋을 늘리거나 안쪽으로 이동하세요.` });
        }
      });
    }

    const cogX = totalArea > 0 ? sumX / totalArea : doc.boardW / 2;
    const cogOffsetMm = Number((cogX - doc.boardW / 2).toFixed(1));
    if (Math.abs(cogOffsetMm) > 14 && doc.stickType !== 'none') {
      warnings.push({ level: 'warn', text: `무게중심이 ${cogOffsetMm > 0 ? '오른쪽' : '왼쪽'}으로 ${Math.abs(cogOffsetMm)}mm 치우침 — 아크릴 2개 지지 권장` });
    }
    if (doc.genre === 'money') {
      const mh = generateMoneyHoles(doc);
      if (mh.length >= 2) {
        const pitchMm = Number(Math.hypot(mh[1].cx - mh[0].cx, mh[1].cy - mh[0].cy).toFixed(1));
        if (pitchMm < 22) {
          warnings.push({ level: 'warn', text: `5만원권(154×68mm) 지폐 말기 홀 간격(${pitchMm}mm)이 좁아 지폐끼리 겹칩니다 (최소 24mm 이상 권장)` });
        }
      }
    }

    const paperCost = gundamSheets.reduce((acc, g) => acc + Math.round((g.paper?.costPerSheet || 500) * 0.45), 0);
    const subCost = (doc.stickType === 'acrylic_double' ? 400 : doc.stickType === 'none' ? 0 : 200) + 350;
    const totalCost = paperCost + subCost;
    const recPrice = Math.ceil((totalCost * 3.8 + 4000) / 1000) * 1000;
    return { warnings, microParts, cogX, cogOffsetMm, totalCost, recPrice };
  }, [doc, gundamSheets]);

  const batchNames = useMemo(() => {
    return String(doc.batchNamesText || '')
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 30);
  }, [doc.batchNamesText]);

  // 실루엣 비즈니스 300×300mm 자동 네스팅 (Bin-Packing) 실시간 연산
  const autoNestingResult = useMemo(() => {
    const nestParts = (doc.parts || []).map((p) => {
      const b = getPartBounds(p);
      return {
        id: p.id,
        name: p.name || p.text || '파츠',
        text: p.text || '',
        w: Math.max(8, Math.round(b.w)),
        h: Math.max(8, Math.round(b.h)),
        color: p.color || papersMap[p.paperId]?.color || '#F4C2C2',
        paperId: p.paperId
      };
    });
    return computeAutoNesting300Mat(nestParts, 300, 300, nestGapMm, 8);
  }, [doc.parts, papersMap, nestGapMm]);

  const handleDownloadNestedMatSvg = () => {
    if (!doc.parts.length) return notify('먼저 캔버스에 토퍼 파츠나 문구를 배치해 주세요.');
    const svgXml = buildSilhouetteBusinessMatSvg(autoNestingResult, {
      title: `${doc.title}_300Mat`,
      weedingOn: showWeedingLines,
      regMarksOn: regMarksOn || doc.method === 'print_cut' || doc.genre === 'photo',
      commercialState: commercial
    });
    triggerFileDownload(svgXml, `${doc.title.replace(/\s+/g, '_')}_300x300_AutoNest.svg`, 'image/svg+xml');
    notify(`300×300mm 자동 네스팅 매트 SVG 저장 완료 (충진율 ${autoNestingResult.fillPct}% · 절약 ${autoNestingResult.savedHeightMm}mm)`);
  };

  // 실루엣 Replicate 복제 패턴 (가로3 / 2×2 / 좌우대칭 / 방사형6)
  const handleReplicateSelected = (repMode) => {
    if (!selectedPart) return notify('복제할 파츠를 먼저 선택해 주세요.');
    const b = getPartBounds(selectedPart);
    const transforms = buildReplicateTransforms(b, repMode, doc.boardW, doc.boardH);
    if (!transforms.length) return;
    const clones = transforms.map((tr, idx) => {
      const dx = tr.absX != null ? tr.absX - b.x : (tr.dx || 0);
      const dy = tr.absY != null ? tr.absY - b.y : (tr.dy || 0);
      const nextRot = ((Number(selectedPart.rot) || 0) + (tr.rot || 0)) % 360;
      if (selectedPart.kind === 'poly' && selectedPart.nodes?.length >= 3) {
        const cx = b.x + b.w / 2;
        const nextNodes = selectedPart.nodes.map((pt) => {
          const sx = tr.flipX ? (cx - (pt.x - cx)) : pt.x;
          return {
            x: Number((sx + dx).toFixed(1)),
            y: Number((pt.y + dy).toFixed(1))
          };
        });
        const nb = getPolyBounds(nextNodes);
        return {
          ...selectedPart,
          id: uid('rep'),
          name: `${selectedPart.name || '도형'} 복제${idx + 1}`,
          nodes: nextNodes,
          x: nb.x,
          y: nb.y,
          w: nb.w,
          h: nb.h,
          rot: nextRot
        };
      }
      return {
        ...selectedPart,
        id: uid('rep'),
        name: `${selectedPart.name || selectedPart.text || '파츠'} 복제${idx + 1}`,
        x: snapStep((Number(selectedPart.x) || 0) + dx, 0.5),
        y: snapStep((Number(selectedPart.y) || 0) + dy, 0.5),
        rot: tr.flipX ? -nextRot : nextRot
      };
    });
    commitDoc((prev) => ({ ...prev, parts: [...prev.parts, ...clones] }), true);
    const labelMap = { row3: '가로 3개', grid2x2: '2×2 격자', mirror_right: '좌우대칭', radial6: '방사형 6개' };
    notify(`실루엣 Replicate [${labelMap[repMode] || repMode}] +${clones.length}개 복제 완료!`);
  };

  const handleSelectGenre = (genreId) => {
    const preset = createBlankTopperDoc(genreId);
    commitDoc(preset, true);
    setSelectedPartId(preset.parts[0]?.id || null);
    notify(`[${TOPPER_GENRES.find((g) => g.id === genreId)?.name}] 전용 물리 규격이 세팅되었습니다.`);
  };

  const updateSelectedPart = (patch, recordUndo = false) => {
    if (!selectedPart) return;
    commitDoc((prev) => ({
      ...prev,
      parts: prev.parts.map((p) => (p.id === selectedPart.id ? { ...p, ...patch } : p))
    }), recordUndo);
  };

  const handleCenterAlignSelected = () => {
    if (!selectedPart) return;
    if (selectedPart.kind === 'poly' && selectedPart.nodes?.length >= 3) {
      const b = getPolyBounds(selectedPart.nodes);
      const targetX = Math.round((doc.boardW - b.w) / 2);
      const dx = targetX - b.x;
      const movedNodes = selectedPart.nodes.map((pt) => ({ x: Number((pt.x + dx).toFixed(1)), y: pt.y }));
      updateSelectedPart({ nodes: movedNodes, x: targetX }, true);
      notify('선택 폴리곤 파츠를 수평 정중앙에 맞췄습니다.');
      return;
    }
    const cx = selectedPart.kind === 'text' ? Math.round(doc.boardW / 2) : Math.round((doc.boardW - selectedPart.w) / 2);
    updateSelectedPart({ x: cx }, true);
    notify('선택 파츠를 수평 정중앙에 맞췄습니다.');
  };

  const handleAddBuiltinPart = (bp) => {
    const np = {
      id: uid('p'),
      kind: 'shape',
      presetId: bp.id,
      name: bp.name,
      x: Math.round(doc.boardW / 2 - bp.w / 2),
      y: Math.round(doc.boardH / 2 - bp.h / 2),
      w: bp.w,
      h: bp.h,
      rot: 0,
      layerIdx: 2,
      paperId: bp.defaultPaper || 'paper_mermaid_210',
      color: bp.defaultColor || '#F472B6',
      path: bp.path,
      subLayers: bp.subLayers || null,
      applyMode: bp.w <= 22 ? 'tweezer' : 'manual'
    };
    commitDoc((prev) => ({ ...prev, parts: [...prev.parts, np] }), true);
    setSelectedPartId(np.id);
    notify(`다층 파츠 [${bp.name}] 추가됨`);
  };

  const handleAddTextPart = () => {
    const np = {
      id: uid('p'),
      kind: 'text',
      name: `문구 ${doc.parts.length + 1}`,
      text: '축하해요',
      x: Math.round(doc.boardW / 2),
      y: Math.round(doc.boardH * 0.65),
      fontSize: 18,
      fontWeight: 900,
      rot: 0,
      layerIdx: 2,
      paperId: 'vinyl_holo_sheet',
      color: '#FFFFFF',
      applyMode: 'transfer'
    };
    commitDoc((prev) => ({ ...prev, parts: [...prev.parts, np] }), true);
    setSelectedPartId(np.id);
  };

  const handleUploadCustomPaperPhoto = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        const side = Math.min(img.width, img.height) * 0.8;
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
        const px = ctx.getImageData(64, 64, 128, 128).data;
        let r = 0, g = 0, b = 0, cnt = 0;
        for (let i = 0; i < px.length; i += 16) { r += px[i]; g += px[i + 1]; b += px[i + 2]; cnt++; }
        const hex = '#' + [r, g, b].map((v) => Math.round(v / Math.max(1, cnt)).toString(16).padStart(2, '0')).join('').toUpperCase();
        setNewPaperPhoto(c.toDataURL('image/jpeg', 0.85));
        setNewPaperColor(hex);
        if (!newPaperName) setNewPaperName(file.name.replace(/\.[^.]+$/, '').slice(0, 16));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCustomPaper = () => {
    if (!newPaperPhoto) return notify('먼저 특수지/반짝이지 사진을 올려주세요.');
    const item = {
      id: uid('cpaper'),
      name: newPaperName.trim() || '내 특수지',
      group: '내 업로드 색지',
      gsm: '커스텀',
      color: newPaperColor,
      color2: newPaperColor,
      textureUrl: newPaperPhoto,
      finish: newPaperFinish,
      opacity: newPaperFinish === 'vellum' ? 0.65 : 1,
      thicknessMm: 0.35,
      blade: Number(newPaperBlade) || 6,
      force: Number(newPaperForce) || 31,
      speed: 2,
      passes: 2,
      overcut: true,
      mirrorCut: newPaperMirror,
      costPerSheet: 1200
    };
    const next = [item, ...customPapers].slice(0, 20);
    setCustomPapers(next);
    safeStorage.save(CUSTOM_PAPER_STORAGE_KEY, next);
    if (selectedPart) updateSelectedPart({ paperId: item.id, color: item.color }, true);
    setNewPaperName('');
    setNewPaperPhoto('');
    notify(`내 색지함에 [${item.name}] 저장 완료`);
  };

  const handleImportSilhouetteSvg = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result || '');
      const svgEl = new DOMParser().parseFromString(txt, 'image/svg+xml').querySelector('svg');
      if (!svgEl) return notify('유효한 SVG 파일이 아닙니다.');
      const paths = Array.from(svgEl.querySelectorAll('path')).slice(0, 8);
      if (paths.length === 0) return notify('SVG 내 벡터 패스를 찾지 못했습니다.');
      const imported = paths.map((el, idx) => ({
        id: uid('imp'),
        kind: 'shape',
        name: el.getAttribute('id') || `${file.name.replace(/\.svg$/i, '')}_${idx + 1}`,
        x: 30 + idx * 8,
        y: 24 + idx * 6,
        w: 56,
        h: 56,
        rot: 0,
        layerIdx: 2,
        paperId: 'paper_mermaid_210',
        color: el.getAttribute('fill') && el.getAttribute('fill') !== 'none' ? el.getAttribute('fill') : '#E57A93',
        path: el.getAttribute('d') || '',
        applyMode: 'manual'
      }));
      commitDoc((prev) => ({ ...prev, parts: [...prev.parts, ...imported] }), true);
      const nextVault = [...imported.map((it) => ({ ...it, cat: '가져온 SVG' })), ...customParts].slice(0, 24);
      setCustomParts(nextVault);
      safeStorage.save(CUSTOM_PARTS_STORAGE_KEY, nextVault);
      notify(`SVG 파츠 ${imported.length}개가 캔버스와 파츠함에 추가되었습니다.`);
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    if (!layerizeOpen || !layerizeRawImg) return undefined;
    let alive = true;
    setLayerizeBusy(true);
    vectorizePhotoToTopperLayers(layerizeRawImg, {
      layerCount: layerizeCount,
      tolerance: layerizeTol,
      boardW: doc.boardW,
      boardH: doc.boardH
    }).then((res) => {
      if (alive) {
        setLayerizeResult(res);
        setLayerizeBusy(false);
      }
    });
    return () => { alive = false; };
  }, [layerizeOpen, layerizeRawImg, layerizeCount, layerizeTol, doc.boardW, doc.boardH]);

  const handlePhotoToTopperUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        setLayerizeRawImg(im);
        setLayerizeCount(3);
        setLayerizeTol(38);
        setLayerizeOpen(true);
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleCommitPhotoTopperLayers = () => {
    if (!layerizeResult.layers.length) return;
    commitDoc((prev) => ({
      ...prev,
      title: `${prev.title.split(' ')[0]} 사진 토퍼 (${layerizeResult.layers.length}색 분리)`,
      parts: [...prev.parts, ...layerizeResult.layers]
    }), true);
    setSelectedPartId(layerizeResult.layers[0]?.id || null);
    setLayerizeOpen(false);
    setViewMode('3d');
    setExplodePct(36);
    notify(`사진·그림을 ${layerizeResult.layers.length}겹 색지 토퍼 레이어 + SDF 베이스로 자동 분리했습니다!`);
  };

  const handleAddPhotoPart = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const im = new Image();
      im.onload = () => {
        imgCacheRef.current[dataUrl] = im;
        const baseW = 54;
        const ratio = im.height > 0 && im.width > 0 ? im.height / im.width : 1;
        const calcH = Math.max(18, Math.min(96, Math.round(baseW * ratio)));
        const np = {
          id: uid('photo'),
          kind: 'image',
          name: file.name.replace(/\.[^.]+$/, '').slice(0, 14),
          imageUrl: dataUrl,
          x: Math.round(doc.boardW / 2 - baseW / 2),
          y: 12,
          w: baseW,
          h: calcH,
          rot: 0,
          layerIdx: 2,
          paperId: 'paper_snow_white',
          color: '#FFFFFF',
          applyMode: 'manual'
        };
        commitDoc((prev) => ({ ...prev, parts: [...prev.parts, np] }), true);
        setSelectedPartId(np.id);
        setImgCacheTick((t) => t + 1);
        notify('사진 파츠 추가됨 (원본 비율 유지 · Print & Cut 자동 실루엣)');
      };
      im.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadClientProofPng = () => {
    const srcC = viewMode === '3d' ? threeHostRef.current?.querySelector('canvas') : mainCanvasRef.current;
    if (!srcC) return notify('3D 실물 또는 2D CAD 화면에서 고객 시안을 저장해 주세요.');
    {
      const c = document.createElement('canvas');
      c.width = 1200; c.height = 1200;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(0, 0, 1200, 1200);
      ctx.drawImage(srcC, 100, 90, 1000, 778);

      ctx.save();
      ctx.translate(600, 520);
      ctx.rotate(-Math.PI / 6);
      ctx.font = '900 34px Pretendard, sans-serif';
      ctx.fillStyle = 'rgba(44, 38, 35, 0.08)';
      for (let y = -500; y <= 500; y += 140) {
        for (let x = -600; x <= 600; x += 360) ctx.fillText('BLOSSOM TOPPER · SAMPLE', x, y);
      }
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(60, 920, 1080, 220);
      ctx.strokeStyle = '#E6DDD3';
      ctx.lineWidth = 3;
      ctx.strokeRect(60, 920, 1080, 220);

      ctx.fillStyle = '#2C2623';
      ctx.font = '800 30px Pretendard, sans-serif';
      ctx.fillText(`BLOSSOM TOPPER 시안 확인서 — ${doc.title}`, 96, 976);
      ctx.font = '600 22px Pretendard, sans-serif';
      ctx.fillStyle = '#6B5E57';
      ctx.fillText(`실측 규격: 가로 ${(doc.boardW / 10).toFixed(1)}cm × 세로 ${(doc.boardH / 10).toFixed(1)}cm  |  베이스 +${doc.baseOffsetMm}mm  |  구성 ${gundamSheets.length}색지`, 96, 1020);
      ctx.fillText('※ 모니터 밝기에 따라 실제 반짝이·호일지 색감에 미세한 차이가 있을 수 있습니다. 무단 복제 금지.', 96, 1104);

      gundamSheets.slice(0, 6).forEach((g, idx) => {
        const sx = 96 + idx * 170;
        ctx.fillStyle = g.color || '#222';
        ctx.fillRect(sx, 1042, 26, 26);
        ctx.strokeStyle = '#CBD5E1';
        ctx.strokeRect(sx, 1042, 26, 26);
        ctx.fillStyle = '#334155';
        ctx.font = '700 17px Pretendard, sans-serif';
        ctx.fillText(`${g.sheetCode}. ${g.paper.name.slice(0, 8)}`, sx + 34, 1061);
      });

      applyCommercialWatermarkToCanvas(ctx, 1200, 1200, commercial, true);
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = `${doc.title.replace(/\s+/g, '_')}_고객시안_워터마크.png`;
      a.click();
      notify('도용 방지 워터마크 고객 시안 PNG가 저장되었습니다.');
    }
  };

  const handleOpenCteeManualPrint = () => {
    const win = window.open('', '_blank', 'width=960,height=1080');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    const svgStr = buildTopperExportSvg(doc, papersMap, { cutLinesOnly: false });
    const rowsHtml = gundamSheets
      .map(
        (g) => `
      <tr>
        <td style="font-weight:800;text-align:center;">시트 ${g.sheetCode}</td>
        <td><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${g.color};border:1px solid #999;vertical-align:middle;margin-right:6px;"></span>${g.paper.name}</td>
        <td>날 ${g.paper.blade} · 강도 ${g.paper.force} · 속도 ${g.paper.speed} · ${g.paper.passes}패스 ${g.paper.mirrorCut ? '<b>(좌우반전 뒷면컷)</b>' : ''}</td>
        <td>${g.items.map((it) => `${it.code} ${it.name}`).join(', ')}</td>
      </tr>`
      )
      .join('');

    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${doc.title} — 조립·커팅 매뉴얼</title>
      <style>
        body{font-family:'Pretendard','Malgun Gothic',sans-serif;margin:20mm;color:#222;line-height:1.5;}
        h1{font-size:20px;margin:0 0 6px;} .sub{color:#666;font-size:12px;margin-bottom:14px;}
        .box{border:1px solid #ddd;border-radius:10px;padding:12px;margin-bottom:14px;background:#faf8f5;}
        table{width:100%;border-collapse:collapse;font-size:11.5px;margin-top:8px;}
        th,td{border:1px solid #d6d3d1;padding:6px 8px;text-align:left;} th{background:#f3efe9;}
        @media print{.no-print{display:none;}}
      </style></head><body>
      <div class="no-print" style="text-align:right;margin-bottom:10px;"><button onclick="window.print()" style="padding:8px 16px;font-weight:700;cursor:pointer;">A4 PDF 저장 / 인쇄</button></div>
      <h1>BLOSSOM TOPPER · 토퍼 건담 키트 조립 &amp; 실루엣 커팅 매뉴얼</h1>
      <div class="sub">도안명: <b>${doc.title}</b> | 규격: ${doc.boardW}×${doc.boardH}mm | 공법: ${TOPPER_METHODS.find((m) => m.id === doc.method)?.name} | 권장 판매가: ${physicsReport.recPrice.toLocaleString()}원</div>
      <div class="box" style="text-align:center;">${svgStr}</div>
      <h3 style="font-size:14px;margin:12px 0 4px;">1. 색지별 건담 커팅 시트 &amp; 실루엣 카메오 권장 세팅</h3>
      <table><thead><tr><th>시트</th><th>추천 색지/시트지</th><th>카메오 커팅 세팅</th><th>포함 파츠 코드</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <h3 style="font-size:14px;margin:14px 0 4px;">2. 조립 순서 &amp; 라이선스 고지 (Ctee / 디지털 도안 판매용)</h3>
      <div class="box" style="font-size:12px;">
        1) 시트 A(통합 베이스)를 먼저 커팅하고, 호일·글리터 시트는 뒷면 커팅(좌우 반전)으로 깔끔하게 재단합니다.<br/>
        2) <b>[보조시트 전사]</b> 태그가 붙은 글자 시트는 투명 전사시트로 간격 그대로 떠서 베이스 위에 한 번에 부착합니다.<br/>
        3) <b>[핀셋 부착]</b> 태그 미세 파츠(하트·별·볼터치)는 핀셋으로 정밀 배치하고, 층간 입체감은 ${doc.foamMm}mm 폼테이프를 사용합니다.<br/>
        4) 본 도안의 저작권은 <b>블라썸토퍼(@blossom_topper_)</b>에 있으며 무단 재배포·재판매를 금지합니다.
      </div></body></html>`);
    win.document.close();
  };

  const getCanvasBoardCoords = (e) => {
    const c = mainCanvasRef.current;
    if (!c) return { bx: 0, by: 0, scale: 1 };
    const rect = c.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 720;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 560;
    const padL = 42, padT = 36, padR = 24, padB = 34;
    const scale = Math.min((720 - padL - padR) / doc.boardW, (560 - padT - padB) / doc.boardH);
    const offX = padL + (720 - padL - padR - doc.boardW * scale) / 2;
    const offY = padT + (560 - padT - padB - doc.boardH * scale) / 2;
    return { bx: (cx - offX) / scale, by: (cy - offY) / scale, scale };
  };

  const handleDropPartOnCanvas = (e) => {
    e.preventDefault();
    const pid = e.dataTransfer?.getData('text/blossom-topper-part');
    if (!pid) return;
    const bp = BUILTIN_TOPPER_PARTS.find((x) => x.id === pid);
    if (!bp) return;
    const { bx, by } = getCanvasBoardCoords(e);
    const np = {
      id: uid('p'),
      kind: 'shape',
      presetId: bp.id,
      name: bp.name,
      x: snapStep(bx - bp.w / 2, 0.5),
      y: snapStep(by - bp.h / 2, 0.5),
      w: bp.w,
      h: bp.h,
      rot: 0,
      layerIdx: 2,
      paperId: bp.defaultPaper || 'paper_mermaid_210',
      color: bp.defaultColor || '#F472B6',
      path: bp.path,
      subLayers: bp.subLayers || null,
      applyMode: bp.w <= 22 ? 'tweezer' : 'manual'
    };
    commitDoc((prev) => ({ ...prev, parts: [...prev.parts, np] }), true);
    setSelectedPartId(np.id);
    notify(`다층 파츠 [${bp.name}] 드롭 배치 완료`);
  };

  const handleCanvasPointerDown = (e) => {
    const { bx, by } = getCanvasBoardCoords(e);

    // 1) 나이프(Knife) 2분할 도구: 드래그 절단선 시작
    if (cadTool === 'knife') {
      const p1 = { x: snapStep(bx, 0.5), y: snapStep(by, 0.5) };
      setKnifeDraft({ x1: p1.x, y1: p1.y, x2: p1.x, y2: p1.y });
      draggingRef.current = { mode: 'knife', startBx: p1.x, startBy: p1.y };
      return;
    }

    // 2) 자유 스케치(Freehand Poly) 도구: 다각형 파츠 드로잉 시작
    if (cadTool === 'sketch') {
      const pt = { x: snapStep(bx, 0.5), y: snapStep(by, 0.5) };
      setSketchDraft([pt]);
      draggingRef.current = { mode: 'sketch', lastX: pt.x, lastY: pt.y };
      return;
    }

    // 3) 선택/이동/리사이즈 도구
    if (selectedPart) {
      const sb = getPartBounds(selectedPart);
      if (Math.hypot(bx - (sb.x + sb.w), by - (sb.y + sb.h)) <= 8) {
        setUndoStack((u) => [doc, ...u.slice(0, 24)]);
        draggingRef.current = {
          mode: 'resize',
          partId: selectedPart.id,
          kind: selectedPart.kind,
          startBx: bx,
          startBy: by,
          origX: sb.x,
          origY: sb.y,
          origW: sb.w || 40,
          origH: sb.h || 40,
          origFs: selectedPart.fontSize || 18,
          origNodes: selectedPart.nodes ? selectedPart.nodes.map((n) => ({ ...n })) : null
        };
        return;
      }
    }
    for (let i = doc.parts.length - 1; i >= 0; i--) {
      const p = doc.parts[i];
      const b = getPartBounds(p);
      if (bx >= b.x - 6 && bx <= b.x + b.w + 6 && by >= b.y - 6 && by <= b.y + b.h + 6) {
        setSelectedPartId(p.id);
        setUndoStack((u) => [doc, ...u.slice(0, 24)]);
        draggingRef.current = {
          mode: 'move',
          partId: p.id,
          startBx: bx,
          startBy: by,
          origX: p.x,
          origY: p.y,
          origNodes: p.nodes ? p.nodes.map((n) => ({ ...n })) : null
        };
        return;
      }
    }
    setSelectedPartId(null);
  };

  const handleSvgPointerMove = (e) => {
    const c = mainCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    setShimmerAngle(Math.round(15 + nx * 130));
    if (!draggingRef.current) return;
    const { bx, by } = getCanvasBoardCoords(e);
    const d = draggingRef.current;

    if (d.mode === 'knife') {
      setKnifeDraft({ x1: d.startBx, y1: d.startBy, x2: snapStep(bx, 0.5), y2: snapStep(by, 0.5) });
      return;
    }

    if (d.mode === 'sketch') {
      const sx = snapStep(bx, 0.5);
      const sy = snapStep(by, 0.5);
      if (Math.hypot(sx - d.lastX, sy - d.lastY) >= 2.5) {
        d.lastX = sx;
        d.lastY = sy;
        setSketchDraft((prev) => [...prev, { x: sx, y: sy }]);
      }
      return;
    }

    if (d.mode === 'resize') {
      const delta = Math.max(bx - d.startBx, by - d.startBy);
      setDoc((prev) => ({
        ...prev,
        parts: prev.parts.map((p) => {
          if (p.id !== d.partId) return p;
          if (p.kind === 'text') return { ...p, fontSize: Math.max(8, Math.min(64, Math.round(d.origFs + delta * 0.45))) };
          const nw = Math.max(12, Math.min(180, Math.round(d.origW + delta)));
          const nh = Math.max(12, Math.round(nw * (d.origH / Math.max(1, d.origW))));
          if (p.kind === 'poly' && d.origNodes) {
            const sx = nw / Math.max(1, d.origW);
            const sy = nh / Math.max(1, d.origH);
            const scaledNodes = d.origNodes.map((n) => ({
              x: Number((d.origX + (n.x - d.origX) * sx).toFixed(1)),
              y: Number((d.origY + (n.y - d.origY) * sy).toFixed(1))
            }));
            const nb = getPolyBounds(scaledNodes);
            return { ...p, nodes: scaledNodes, x: nb.x, y: nb.y, w: nb.w, h: nb.h };
          }
          return { ...p, w: nw, h: nh };
        })
      }));
      return;
    }
    const dx = snapStep(bx - d.startBx, 0.5);
    const dy = snapStep(by - d.startBy, 0.5);
    setDoc((prev) => ({
      ...prev,
      parts: prev.parts.map((p) => {
        if (p.id !== d.partId) return p;
        if (p.kind === 'poly' && d.origNodes) {
          const movedNodes = d.origNodes.map((n) => ({
            x: Number((n.x + dx).toFixed(1)),
            y: Number((n.y + dy).toFixed(1))
          }));
          const nb = getPolyBounds(movedNodes);
          return { ...p, nodes: movedNodes, x: nb.x, y: nb.y, w: nb.w, h: nb.h };
        }
        return { ...p, x: snapStep(d.origX + dx, 0.5), y: snapStep(d.origY + dy, 0.5) };
      })
    }));
  };

  const handleSvgPointerUp = () => {
    const d = draggingRef.current;
    draggingRef.current = null;
    if (!d) return;

    // 나이프 2분할 최종 절단 실행 (Sutherland-Hodgman)
    if (d.mode === 'knife' && knifeDraft) {
      const p1 = { x: knifeDraft.x1, y: knifeDraft.y1 };
      const p2 = { x: knifeDraft.x2, y: knifeDraft.y2 };
      setKnifeDraft(null);
      const cutLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (cutLen < 6) return;

      const nx = -(p2.y - p1.y) / cutLen;
      const ny = (p2.x - p1.x) / cutLen;
      let splitCount = 0;
      let firstNewId = null;

      const targetIds = selectedPart ? [selectedPart.id] : doc.parts.map((p) => p.id);
      const nextParts = [];
      doc.parts.forEach((p) => {
        if (!targetIds.includes(p.id)) {
          nextParts.push(p);
          return;
        }
        const nodes = partToPolygonNodes(p);
        const sliced = slicePolygonByLine(nodes, p1, p2);
        if (sliced && sliced[0].length >= 3 && sliced[1].length >= 3) {
          splitCount += 1;
          const nudge = 1.2;
          const nodesA = sliced[0].map((pt) => ({ x: Number((pt.x + nx * nudge).toFixed(1)), y: Number((pt.y + ny * nudge).toFixed(1)) }));
          const nodesB = sliced[1].map((pt) => ({ x: Number((pt.x - nx * nudge).toFixed(1)), y: Number((pt.y - ny * nudge).toFixed(1)) }));
          const bA = getPolyBounds(nodesA);
          const bB = getPolyBounds(nodesB);
          const idA = uid('knfA');
          const idB = uid('knfB');
          if (!firstNewId) firstNewId = idA;
          nextParts.push(
            {
              id: idA,
              kind: 'poly',
              name: `${p.name || p.text || '파츠'}-A`,
              nodes: nodesA,
              x: bA.x,
              y: bA.y,
              w: bA.w,
              h: bA.h,
              rot: 0,
              layerIdx: p.layerIdx || 2,
              paperId: p.paperId || 'paper_mermaid_210',
              color: p.color || '#F472B6',
              applyMode: p.applyMode || 'manual'
            },
            {
              id: idB,
              kind: 'poly',
              name: `${p.name || p.text || '파츠'}-B`,
              nodes: nodesB,
              x: bB.x,
              y: bB.y,
              w: bB.w,
              h: bB.h,
              rot: 0,
              layerIdx: p.layerIdx || 2,
              paperId: p.paperId || 'paper_mermaid_210',
              color: p.color === '#F472B6' ? '#FBBF24' : '#E57A93',
              applyMode: p.applyMode || 'manual'
            }
          );
        } else {
          nextParts.push(p);
        }
      });

      if (splitCount > 0) {
        commitDoc((prev) => ({ ...prev, parts: nextParts }), true);
        if (firstNewId) setSelectedPartId(firstNewId);
        setCadTool('select');
        notify(`나이프 분할 완료! ${splitCount}개 파츠가 2개의 독립 색지 조각으로 절단되었습니다.`);
      } else {
        notify('파츠를 가로지르도록 나이프 선을 길게 드래그해 주세요.');
      }
      return;
    }

    // 자유 스케치 닫힌 폴리곤 파츠 확정
    if (d.mode === 'sketch') {
      const pts = sketchDraft;
      setSketchDraft([]);
      if (pts.length >= 3) {
        const b = getPolyBounds(pts);
        if (b.w >= 6 && b.h >= 6) {
          const np = {
            id: uid('sk'),
            kind: 'poly',
            name: `자유도형 ${doc.parts.length + 1}`,
            nodes: pts,
            x: b.x,
            y: b.y,
            w: b.w,
            h: b.h,
            rot: 0,
            layerIdx: 2,
            paperId: 'paper_mermaid_210',
            color: '#F472B6',
            applyMode: 'manual'
          };
          commitDoc((prev) => ({ ...prev, parts: [...prev.parts, np] }), true);
          setSelectedPartId(np.id);
          setCadTool('select');
          notify(`자유 스케치 색지 파츠 (${b.w}×${b.h}mm) 생성 완료!`);
        }
      }
    }
  };

  const ui = {
    bg: isDark ? 'bg-[#141210] text-[#F4EFEA]' : 'bg-[#F8F5F0] text-[#2C2623]',
    panel: isDark ? 'bg-[#1D1A17]' : 'bg-white',
    subPanel: isDark ? 'bg-[#25211D] border-white/10' : 'bg-[#FAF7F2] border-[#EAE1D7]',
    border: isDark ? 'border-white/10' : 'border-[#E6DDD3]',
    muted: isDark ? 'text-[#A89F98]' : 'text-[#786C65]',
    btn: isDark ? 'bg-[#28231F] hover:bg-[#332D28] border-white/10 text-[#F4EFEA]' : 'bg-white hover:bg-[#F3ECE4] border-[#E0D6CB] text-[#2C2623]',
    btnActive: isDark ? 'bg-[#C47B6A] text-white border-[#C47B6A]' : 'bg-[#3A322E] text-white border-[#3A322E]',
    input: isDark ? 'bg-[#151311] border-white/15 text-white' : 'bg-white border-[#DDD3C8] text-[#2C2623]'
  };

  const moneyHoles = useMemo(() => (doc.genre === 'money' ? generateMoneyHoles(doc) : []), [doc]);

  useEffect(() => {
    const urls = [
      ...doc.parts.filter((p) => p.kind === 'image' && p.imageUrl).map((p) => p.imageUrl),
      ...customPapers.filter((cp) => cp.textureUrl).map((cp) => cp.textureUrl)
    ];
    urls.forEach((u) => {
      if (!imgCacheRef.current[u]) {
        const im = new Image();
        im.onload = () => { imgCacheRef.current[u] = im; setImgCacheTick((t) => t + 1); };
        im.src = u;
      }
    });
  }, [doc.parts, customPapers]);

  const { status: threeStatus } = useThreeViewport({
    containerRef: threeHostRef,
    active: viewMode === '3d',
    isDark,
    bgHex: doc.genre === 'travel' && showContextBg ? '#9BD6F5' : (isDark ? '#161412' : '#F3EDE6'),
    autoRotate: autoRotate3D,
    initialYaw: 0.28,
    initialPitch: 0.18,
    initialDist: 5.2,
    onSceneBuild: (THREE, root, bundle) => {
      buildTopper3DScene(THREE, root, bundle, doc, papersMap, {
        explodePct,
        showStick,
        showContextBg,
        moneyHoles,
        cogX: physicsReport.cogX,
        shakerSeed,
        imgCache: imgCacheRef.current
      });
    },
    deps: [doc, papersMap, explodePct, showStick, showContextBg, moneyHoles, physicsReport.cogX, shakerSeed, imgCacheTick]
  });

  useEffect(() => {
    if (viewMode === '3d' || viewMode === 'gundam' || !mainCanvasRef.current) return;
    renderTopperPrecision2DCad(mainCanvasRef.current, doc, papersMap, {
      viewMode,
      shimmerAngle,
      selectedPartId: selectedPart?.id || null,
      isDark,
      moneyHoles,
      cogX: physicsReport.cogX,
      knifeDraft,
      sketchDraft,
      showWeedingLines,
      imgCache: imgCacheRef.current
    });
    if (showRegMarks && mainCanvasRef.current) {
      const c = mainCanvasRef.current;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rctx = c.getContext('2d');
      const padL = 42, padT = 36, padR = 24, padB = 34;
      const sc = Math.min((720 - padL - padR) / doc.boardW, (560 - padT - padB) / doc.boardH);
      const ox = padL + (720 - padL - padR - doc.boardW * sc) / 2;
      const oy = padT + (560 - padT - padB - doc.boardH * sc) / 2;
      rctx.save();
      rctx.scale(dpr, dpr);
      drawSilhouetteRegMarksCanvas(rctx, ox, oy, doc.boardW, doc.boardH, sc, 8);
      rctx.restore();
    }
  }, [doc, papersMap, viewMode, shimmerAngle, selectedPart, isDark, moneyHoles, physicsReport.cogX, knifeDraft, sketchDraft, showWeedingLines, imgCacheTick, showRegMarks]);
  const partCats = ['전체', '보태니컬', '프레임', '아이콘', '리본', '데코', '여행'];

  const headerContent = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2.5 w-full">
      <div className="flex items-center justify-between gap-1.5 flex-nowrap min-w-0">
        <div className="flex items-center gap-1.5 flex-nowrap min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-[#C47B6A] text-white font-mono text-[10px] font-black tracking-wider shrink-0">TOPPER PRO</span>
          <input
            type="text"
            value={doc.title}
            onChange={(e) => setDoc((p) => ({ ...p, title: e.target.value }))}
            className={`h-[30px] px-2 rounded-lg border text-[12px] font-extrabold outline-none w-28 sm:w-48 min-w-0 ${ui.input}`}
          />
          <button type="button" disabled={!undoStack.length} onClick={handleUndo} title="되돌리기" className={`w-[30px] h-[30px] rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0 ${ui.btn}`}>
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button type="button" disabled={!redoStack.length} onClick={handleRedo} title="다시실행" className={`w-[30px] h-[30px] rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0 ${ui.btn}`}>
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex sm:hidden items-center gap-1 flex-nowrap shrink-0">
          <button type="button" onClick={handleSaveToVault} className={`h-[30px] px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
            <Save className="w-3.5 h-3.5" /> 저장
          </button>
          <button
            type="button"
            onClick={() => { if (!commercial.requireFeature('dxf_svg_export', '실루엣 1:1 DXF 내보내기')) return; triggerFileDownload(buildTopperSilhouetteDxf(doc, papersMap), `${doc.title.replace(/\s+/g, '_')}_SilhouetteBasic.dxf`, 'application/dxf'); }}
            className={`h-[30px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}
          >
            <FileCode2 className="w-3.5 h-3.5 text-[#C47B6A]" /> DXF<PlanLockPill featureKey="dxf_svg_export" />
          </button>
        </div>
      </div>

      <div className={`flex items-center p-0.5 rounded-xl border overflow-x-auto no-sb ${ui.subPanel}`}>
        {[
          { id: 'cad', label: '1. 2D CAD' },
          { id: 'blueprint', label: `2. 평면도 분리(${blueprintLayers.length})` },
          { id: '3d', label: '3. 3D 실물' },
          { id: 'xray', label: 'X-Ray 커팅' },
          { id: 'gundam', label: `매트(${gundamSheets.length})` }
        ].map((vm) => (
          <button
            key={vm.id}
            type="button"
            onClick={() => setViewMode(vm.id)}
            className={`flex-1 sm:flex-none h-[28px] sm:h-[26px] px-2 sm:px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer whitespace-nowrap ${viewMode === vm.id ? ui.btnActive : ui.muted}`}
          >
            {vm.label}
          </button>
        ))}
      </div>

      <div className="hidden sm:flex items-center gap-1.5 flex-nowrap shrink-0">
        <button type="button" onClick={handleSaveToVault} className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
          <Save className="w-3.5 h-3.5" /> 저장
        </button>
        <button
          type="button"
          onClick={() => { if (!commercial.requireFeature('dxf_svg_export', '실루엣 1:1 DXF 내보내기')) return; triggerFileDownload(buildTopperSilhouetteDxf(doc, papersMap), `${doc.title.replace(/\s+/g, '_')}_SilhouetteBasic.dxf`, 'application/dxf'); }}
          className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}
        >
          <FileCode2 className="w-3.5 h-3.5 text-[#C47B6A]" /> DXF<PlanLockPill featureKey="dxf_svg_export" />
        </button>
        <button type="button" onClick={handleDownloadClientProofPng} className={`h-[30px] px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
          <ShieldCheck className="w-3.5 h-3.5" /> 고객시안
        </button>
      </div>
    </div>
  );

  const subBarContent = (
    <div className={`px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-sb ${ui.subPanel}`}>
      <select
        value={PAPER_SIZE_PRESETS.find((ps) => ps.w === doc.boardW && ps.h === doc.boardH)?.id || 'custom'}
        onChange={(e) => {
          const ps = PAPER_SIZE_PRESETS.find((x) => x.id === e.target.value);
          if (!ps) return;
          commitDoc({ boardW: ps.w, boardH: ps.h }, true);
          notify(`용지 규격 → ${ps.label} (${ps.w}×${ps.h}mm)`);
        }}
        className={`h-7 px-2 rounded-lg border text-[10.5px] font-mono font-bold outline-none cursor-pointer shrink-0 ${ui.input}`}
      >
        {PAPER_SIZE_PRESETS.map((ps) => <option key={ps.id} value={ps.id}>{ps.label} ({ps.w}×{ps.h})</option>)}
        <option value="custom">사용자 ({doc.boardW}×{doc.boardH})</option>
      </select>
      <select
        value={doc.method}
        onChange={(e) => commitDoc({ method: e.target.value }, true)}
        className={`h-7 px-2 rounded-lg border text-[11px] font-bold outline-none cursor-pointer shrink-0 ${ui.input}`}
      >
        {TOPPER_METHODS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
      <button type="button" onClick={() => photoToTopperRef.current?.click()} className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${ui.btnActive}`}>
        <Wand2 className="w-3.5 h-3.5" /> 사진·그림→토퍼 분리
      </button>
      <span className={`text-[10px] font-mono opacity-40 shrink-0`}>|</span>
      {TOPPER_GENRES.map((g) => (
        <button
          key={g.id}
          type="button"
          onClick={() => handleSelectGenre(g.id)}
          title={g.desc}
          className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer transition-all ${doc.genre === g.id ? ui.btnActive : ui.btn}`}
        >
          {g.short}
        </button>
      ))}
    </div>
  );

  const leftPanel = (
    <>
      <div className={`shrink-0 p-2 border-b grid grid-cols-4 gap-1 ${ui.border}`}>
        {[
          { id: 'parts', label: '파츠' },
          { id: 'papers', label: `색지(${allPapers.length})` },
          { id: 'batch', label: '단체' },
          { id: 'vault', label: `보관(${savedProjects.length})` }
        ].map((tb) => (
          <button key={tb.id} type="button" onClick={() => setLeftTab(tb.id)} className={`h-[30px] rounded-lg text-[10.5px] font-extrabold cursor-pointer truncate px-1 ${leftTab === tb.id ? ui.btnActive : ui.btn}`}>
            {tb.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 no-sb">
        {leftTab === 'parts' && (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              <button type="button" onClick={handleAddTextPart} className={`h-8 rounded-xl border text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnActive}`}>
                <Type className="w-3.5 h-3.5" /> 글자
              </button>
              <button type="button" onClick={() => importSvgRef.current?.click()} className={`h-8 rounded-xl border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                <Upload className="w-3.5 h-3.5" /> SVG
              </button>
              <button type="button" onClick={() => photoPartRef.current?.click()} className={`h-8 rounded-xl border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                <ImagePlus className="w-3.5 h-3.5" /> 사진
              </button>
            </div>

            {/* 상업용 다층 적층 토퍼 원클릭 완제품 구도 프리셋 6종 */}
            <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.subPanel}`}>
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-extrabold text-[#C47B6A]">상업용 다층 구도 프리셋</span>
                <span className={`text-[9px] font-mono ${ui.muted}`}>문구·색상 즉시편집</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {TOPPER_COMMERCIAL_PRESETS.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    title={pr.desc}
                    onClick={() => {
                      const nextDoc = { ...createBlankTopperDoc(pr.genre), ...pr.buildDoc(), id: uid('proj') };
                      commitDoc(nextDoc, true);
                      setSelectedPartId(nextDoc.parts?.[0]?.id || null);
                      if (viewMode === 'gundam') setViewMode('cad');
                      notify(`[${pr.label}] 다층 상업 구도 적용 완료 — 문구를 눌러 자유 수정하세요!`);
                    }}
                    className={`px-2 py-1.5 rounded-lg border text-left cursor-pointer hover:border-[#C47B6A] ${ui.btn}`}
                  >
                    <div className="text-[10px] font-extrabold truncate">{pr.label}</div>
                    <div className={`text-[8.5px] truncate ${ui.muted}`}>{pr.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {partCats.map((c) => (
                <button key={c} type="button" onClick={() => setPartCatFilter(c)} className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${partCatFilter === c ? ui.btnActive : ui.btn}`}>
                  {c}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {BUILTIN_TOPPER_PARTS.filter((bp) => partCatFilter === '전체' || bp.cat === partCatFilter).map((bp) => (
                <button key={bp.id} type="button" draggable onDragStart={(e) => { e.dataTransfer.setData('text/blossom-topper-part', bp.id); if (viewMode !== 'cad') setViewMode('cad'); }} onClick={() => { if (viewMode === 'gundam') setViewMode('cad'); handleAddBuiltinPart(bp); }} title="클릭하거나 캔버스로 드래그해 배치하세요" className={`p-2 rounded-xl border flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing hover:border-[#C47B6A] ${ui.subPanel}`}>
                  <img src={getTopperPartThumbDataUrl(bp)} alt={bp.name} className="w-11 h-11 object-contain drop-shadow-sm" />
                  <span className="text-[10.5px] font-bold truncate w-full text-center">{bp.name}</span>
                </button>
              ))}
            </div>

            {customParts.length > 0 && (
              <div className={`pt-2 border-t space-y-1.5 ${ui.border}`}>
                <span className={`text-[10px] font-mono font-bold ${ui.muted}`}>가져온 실루엣/SVG ({customParts.length})</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {customParts.map((cp) => (
                    <button key={cp.id} type="button" onClick={() => commitDoc((prev) => ({ ...prev, parts: [...prev.parts, { ...cp, id: uid('p') }] }), true)} className={`p-2 rounded-xl border text-[10px] font-bold truncate cursor-pointer ${ui.btn}`}>
                      + {cp.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {leftTab === 'papers' && (
          <>
            <div className={`p-2.5 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-[#C47B6A]">+ 내 특수지·반짝이 업로드</span>
                <button type="button" onClick={() => paperFileRef.current?.click()} className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${ui.btnActive}`}>
                  사진 선택
                </button>
              </div>
              {newPaperPhoto && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <img src={newPaperPhoto} alt="특수지" className="w-11 h-11 rounded-lg object-cover border shrink-0" />
                    <div className="flex-1 min-w-0 space-y-1">
                      <input type="text" value={newPaperName} onChange={(e) => setNewPaperName(e.target.value)} placeholder="색지 이름" className={`w-full h-7 px-2 rounded-lg border text-[10.5px] outline-none ${ui.input}`} />
                      <div className="flex items-center gap-1 text-[10px]">
                        <select value={newPaperFinish} onChange={(e) => setNewPaperFinish(e.target.value)} className={`h-6 px-1 rounded border text-[10px] ${ui.input}`}>
                          <option value="glitter">글리터 반짝이</option>
                          <option value="foil">미러 호일</option>
                          <option value="hologram">홀로그램</option>
                          <option value="pearl">펄지</option>
                          <option value="matte">일반/패턴지</option>
                        </select>
                        <label className="inline-flex items-center gap-0.5 cursor-pointer">
                          <input type="checkbox" checked={newPaperMirror} onChange={(e) => setNewPaperMirror(e.target.checked)} />
                          <span>뒷면컷</span>
                        </label>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-mono">날 {newPaperBlade} · 강도 {newPaperForce}</span>
                    <input type="range" min={2} max={10} value={newPaperBlade} onChange={(e) => setNewPaperBlade(Number(e.target.value))} className="w-14" />
                    <button type="button" onClick={handleSaveCustomPaper} className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${ui.btnActive}`}>저장</button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              {allPapers.map((sp) => {
                const isActive = selectedPart?.paperId === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      if (!selectedPart) return;
                      updateSelectedPart({ paperId: sp.id, color: sp.color, applyMode: sp.transferSheet ? 'transfer' : selectedPart.applyMode }, true);
                      notify(`[${selectedPart.name}] → ${sp.name}`);
                    }}
                    className={`w-full p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${isActive ? 'border-[#C47B6A] ring-1 ring-[#C47B6A]' : ''} ${ui.subPanel}`}
                  >
                    <div
                      className="w-8 h-8 rounded-lg border border-black/15 shrink-0 overflow-hidden"
                      style={
                        sp.textureUrl
                          ? { backgroundImage: `url(${sp.textureUrl})`, backgroundSize: 'cover' }
                          : sp.finish === 'hologram'
                          ? { background: 'linear-gradient(135deg,#BAE6FD,#F5D0FE,#FEF08A,#A7F3D0)' }
                          : sp.finish === 'foil' || sp.finish === 'glitter'
                          ? { background: `linear-gradient(135deg,${sp.color},${sp.color2 || '#FFF'},${sp.color})` }
                          : { backgroundColor: sp.color }
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-extrabold truncate">{sp.name}</div>
                      <div className={`text-[9.5px] font-mono truncate ${ui.muted}`}>
                        날{sp.blade}·강도{sp.force}·{sp.passes}P {sp.mirrorCut ? '· 반전컷' : sp.transferSheet ? '· 보조시트' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {leftTab === 'batch' && (
          <div className="space-y-3">
            <div className={`p-2.5 rounded-xl border text-[11px] leading-relaxed ${ui.subPanel}`}>
              <div className="font-extrabold text-[#C47B6A] mb-1">단체 이름 일괄 생성기 (최대 30명)</div>
              <p className={ui.muted}>이름 목록을 붙여넣으면 클릭 즉시 이름이 치환되고 30×30cm 단체 커팅 시트를 준비합니다.</p>
            </div>
            <textarea
              rows={5}
              value={doc.batchNamesText || '태오, 도윤, 지안, 하린, 우주, 서윤, 이준, 시우, 예은'}
              onChange={(e) => setDoc((p) => ({ ...p, batchNamesText: e.target.value }))}
              className={`w-full p-2.5 rounded-xl border text-[11.5px] outline-none resize-none ${ui.input}`}
            />
            <div className="flex flex-wrap gap-1">
              {batchNames.map((nm, i) => (
                <button
                  key={`${nm}_${i}`}
                  type="button"
                  onClick={() => {
                    commitDoc((prev) => {
                      const targetText = prev.parts.find((p) => p.isBatchNameTarget) || prev.parts.find((p) => p.kind === 'text');
                      if (!targetText) return prev;
                      return { ...prev, parts: prev.parts.map((p) => (p.id === targetText.id ? { ...p, text: nm } : p)) };
                    }, true);
                  }}
                  className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}
                >
                  {i + 1}. {nm}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setViewMode('gundam')} className={`w-full h-8 rounded-xl border text-[11px] font-bold cursor-pointer ${ui.btn}`}>
              {batchNames.length}종 단체 커팅 시트 미리보기
            </button>
            <button
              type="button"
              onClick={() => {
                if (!batchNames.length) return notify('이름 목록을 먼저 입력해 주세요.');
                if (!commercial.requireFeature('batch_30_kit', '단체 이름 일괄 커팅 매트')) return; triggerFileDownload(buildBatchNamesMatSvg(doc, batchNames), `${doc.title.replace(/\s+/g, '_')}_단체${batchNames.length}명_300mm매트.svg`, 'image/svg+xml');
                notify(`단체 ${batchNames.length}명 300×300mm 실루엣 매트 SVG 저장 완료!`);
              }}
              className={`w-full h-9 rounded-xl text-[11.5px] font-extrabold cursor-pointer ${ui.btnActive}`}
            >
              단체 {batchNames.length}명 일괄 커팅 매트 SVG 저장
            </button>
          </div>
        )}

        {leftTab === 'vault' && (
          <div className="space-y-2">
            <button type="button" onClick={handleSaveToVault} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
              <Save className="w-3.5 h-3.5" /> 현재 토퍼 도안 보관함에 저장
            </button>
            {savedProjects.length === 0 ? (
              <p className={`text-[11px] text-center py-6 ${ui.muted}`}>저장된 토퍼 도안이 없습니다.</p>
            ) : (
              savedProjects.map((sp) => (
                <div key={sp.id} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${ui.subPanel}`}>
                  <button type="button" onClick={() => { setDoc(sp); notify(`[${sp.title}] 불러옴`); }} className="min-w-0 flex-1 text-left cursor-pointer">
                    <div className="text-[11.5px] font-extrabold truncate">{sp.title}</div>
                    <div className={`text-[9.5px] font-mono ${ui.muted}`}>{sp.boardW}×{sp.boardH}mm · 파츠 {sp.parts?.length || 0}개</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = savedProjects.filter((x) => x.id !== sp.id);
                      setSavedProjects(next);
                      safeStorage.save(SAVED_TOPPERS_KEY, next);
                    }}
                    className="p-1 text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </>
  );

  const rightPanel = (
    <>
      <div className={`shrink-0 p-2 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'props', label: '파츠·베이스' },
          { id: 'physics', label: `검증(${physicsReport.warnings.length})` },
          { id: 'export', label: '판매·출력' }
        ].map((tb) => (
          <button key={tb.id} type="button" onClick={() => setRightTab(tb.id)} className={`h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${rightTab === tb.id ? ui.btnActive : ui.btn}`}>
            {tb.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 no-sb text-[11.5px]">
        {rightTab === 'props' && (
          <>
            {selectedPart && (
              <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-extrabold text-[#C47B6A]">선택 파츠 편집</span>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={handleCenterAlignSelected} title="수평 중앙 정렬" className={`h-[26px] px-2 rounded-lg border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${ui.btn}`}>
                      <AlignCenterHorizontal className="w-3 h-3" /> 중앙
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        commitDoc((prev) => ({ ...prev, parts: prev.parts.filter((p) => p.id !== selectedPart.id) }), true);
                        setSelectedPartId(null);
                      }}
                      className="text-rose-500 text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-0.5"
                    >
                      <Trash2 className="w-3 h-3" /> 삭제
                    </button>
                  </div>
                </div>
                {selectedPart.kind === 'text' && (
                  <>
                    <label className="block space-y-1">
                      <span className={`text-[10px] font-bold ${ui.muted}`}>문구 내용</span>
                      <input type="text" value={selectedPart.text || ''} onChange={(e) => updateSelectedPart({ text: e.target.value })} className={`w-full h-8 px-2.5 rounded-lg border font-bold outline-none ${ui.input}`} />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-0.5">
                        <div className="flex justify-between text-[10px]"><span className={ui.muted}>곡선 아치</span><b className="font-mono">{selectedPart.curveDeg || 0}°</b></div>
                        <input type="range" min={-120} max={120} step={5} value={selectedPart.curveDeg || 0} onChange={(e) => updateSelectedPart({ curveDeg: Number(e.target.value) })} className="w-full" />
                      </label>
                      <label className="space-y-0.5">
                        <div className="flex justify-between text-[10px]"><span className={ui.muted}>자간(mm)</span><b className="font-mono">{selectedPart.letterSpacing || 0}</b></div>
                        <input type="range" min={-2} max={8} step={0.5} value={selectedPart.letterSpacing || 0} onChange={(e) => updateSelectedPart({ letterSpacing: Number(e.target.value) })} className="w-full" />
                      </label>
                    </div>
                  </>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className={`text-[10px] ${ui.muted}`}>{selectedPart.kind === 'text' ? '글자 크기(mm)' : '가로(mm)'}</span>
                    <input
                      type="number"
                      value={selectedPart.kind === 'text' ? selectedPart.fontSize : selectedPart.w}
                      onChange={(e) => updateSelectedPart(selectedPart.kind === 'text' ? { fontSize: Number(e.target.value) } : { w: Number(e.target.value) })}
                      className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className={`text-[10px] ${ui.muted}`}>적층 층 (Z)</span>
                    <select value={selectedPart.layerIdx || 2} onChange={(e) => updateSelectedPart({ layerIdx: Number(e.target.value) }, true)} className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`}>
                      <option value={1}>1층 (베이스 위)</option>
                      <option value={2}>2층 (폼 단차)</option>
                      <option value={3}>3층 (최상단)</option>
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className={`text-[10px] ${ui.muted}`}>부착 방식</span>
                    <select value={selectedPart.applyMode || 'manual'} onChange={(e) => updateSelectedPart({ applyMode: e.target.value }, true)} className={`w-full h-[30px] px-2 rounded-lg border text-[10.5px] ${ui.input}`}>
                      <option value="transfer">보조시트 일괄전사</option>
                      <option value="tweezer">핀셋 미세부착</option>
                      <option value="manual">일반 폼/접착</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className={`text-[10px] ${ui.muted}`}>색상 미세조정</span>
                    <input type="color" value={selectedPart.color || '#FFFFFF'} onChange={(e) => updateSelectedPart({ color: e.target.value })} className="w-full h-[30px] rounded-lg border cursor-pointer" />
                  </label>
                </div>
                <div className="pt-1 border-t space-y-1" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E6DDD3' }}>
                  <span className={`text-[10px] font-bold flex items-center gap-1 ${ui.muted}`}><Copy className="w-3 h-3 text-[#C47B6A]" /> 실루엣 Replicate 복제</span>
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { id: 'row3', l: '가로3' },
                      { id: 'grid2x2', l: '2×2' },
                      { id: 'mirror_right', l: '대칭' },
                      { id: 'radial6', l: '방사6' }
                    ].map((rp) => (
                      <button key={rp.id} type="button" onClick={() => handleReplicateSelected(rp.id)} className={`h-6 rounded-md border text-[10px] font-bold cursor-pointer ${ui.btn}`}>
                        {rp.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className={`p-3 rounded-xl border space-y-2.5 ${ui.subPanel}`}>
              <span className="font-extrabold block">통합 베이스 &amp; 막대 구조</span>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10.5px] ${ui.muted}`}>베이스 색상</span>
                <div className="flex items-center gap-1">
                  {['#1B1A19', '#FFFFFF', '#B89167', '#D4B475', '#F4C2C2'].map((c) => (
                    <button key={c} type="button" onClick={() => commitDoc({ baseColor: c }, true)} className={`w-[22px] h-[22px] rounded-full border cursor-pointer ${doc.baseColor === c ? 'ring-2 ring-[#C47B6A]' : 'border-black/20'}`} style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <label className="block space-y-1">
                <div className="flex justify-between text-[10.5px]"><span>통합 오프셋 (Weld)</span><b className="font-mono">+{doc.baseOffsetMm}mm</b></div>
                <input type="range" min={2} max={8} step={0.5} value={doc.baseOffsetMm} onChange={(e) => setDoc((p) => ({ ...p, baseOffsetMm: Number(e.target.value) }))} className="w-full" />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[10.5px]"><span>폼테이프 입체 단차</span><b className="font-mono">{doc.foamMm}mm</b></div>
                <input type="range" min={0} max={3} step={0.5} value={doc.foamMm} onChange={(e) => setDoc((p) => ({ ...p, foamMm: Number(e.target.value) }))} className="w-full" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className={`text-[10px] ${ui.muted}`}>지지 막대</span>
                  <select value={doc.stickType} onChange={(e) => commitDoc({ stickType: e.target.value }, true)} className={`w-full h-[30px] px-1.5 rounded-lg border text-[10.5px] ${ui.input}`}>
                    <option value="acrylic_single">아크릴 1개</option>
                    <option value="acrylic_double">아크릴 2개(대형)</option>
                    <option value="hand_grip">여행 한손그립</option>
                    <option value="none">막대 없음</option>
                  </select>
                </label>
                {doc.genre === 'cake' && (
                  <label className="space-y-1">
                    <span className={`text-[10px] ${ui.muted}`}>케이크 호수</span>
                    <select value={doc.cakeSize || 'size1'} onChange={(e) => setDoc((p) => ({ ...p, cakeSize: e.target.value }))} className={`w-full h-[30px] px-1.5 rounded-lg border text-[10.5px] ${ui.input}`}>
                      <option value="mini">도시락 (10cm)</option>
                      <option value="size1">1호 (15cm)</option>
                      <option value="size2">2호 (18cm)</option>
                    </select>
                  </label>
                )}
                {doc.genre === 'money' && (
                  <label className="space-y-1">
                    <span className={`text-[10px] ${ui.muted}`}>지폐 말기 홀</span>
                    <select value={doc.moneyHoleCount || 5} onChange={(e) => commitDoc({ moneyHoleCount: Number(e.target.value) }, true)} className={`w-full h-[30px] px-1.5 rounded-lg border font-mono text-[10.5px] ${ui.input}`}>
                      {[3, 5, 7, 10].map((n) => <option key={n} value={n}>{n}홀 (Ø{doc.moneyHoleDiaMm}mm)</option>)}
                    </select>
                  </label>
                )}
                {doc.genre === 'mic' && (
                  <label className="space-y-1">
                    <span className={`text-[10px] ${ui.muted}`}>마이크 바디 Ø</span>
                    <select value={doc.micDiaMm || 38} onChange={(e) => commitDoc({ micDiaMm: Number(e.target.value) }, true)} className={`w-full h-[30px] px-1.5 rounded-lg border font-mono text-[10.5px] ${ui.input}`}>
                      {[32, 38, 42].map((d) => <option key={d} value={d}>Ø{d}mm</option>)}
                    </select>
                  </label>
                )}
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input type="checkbox" checked={doc.includeBackCover} onChange={(e) => commitDoc({ includeBackCover: e.target.checked }, true)} />
                <span>뒷면 막대 마감지(좌우반전) 자동 생성</span>
              </label>
            </div>
          </>
        )}

        {rightTab === 'physics' && (
          <div className="space-y-3">
            <div className={`p-3 rounded-xl border space-y-1.5 ${ui.subPanel}`}>
              <div className="font-extrabold flex items-center gap-1.5">
                {physicsReport.warnings.length === 0 ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <AlertTriangle className="w-4 h-4 text-amber-500" />}
                <span>종이 물리 구조 안전 진단</span>
              </div>
              {physicsReport.warnings.length === 0 ? (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">독립 섬 · 취약부 · 무게중심 모두 안전 통과 — 즉시 커팅 가능</p>
              ) : (
                physicsReport.warnings.map((w, i) => (
                  <div key={i} className={`p-2 rounded-lg text-[10.5px] font-bold ${w.level === 'error' ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'}`}>
                    {w.text}
                  </div>
                ))
              )}
            </div>

            {physicsReport.microParts.length > 0 && (
              <div className={`p-3 rounded-xl border space-y-1 ${ui.subPanel}`}>
                <div className="font-extrabold text-rose-500">핀셋 미세 파츠 감지 ({physicsReport.microParts.length}개)</div>
                <p className={`text-[10.5px] ${ui.muted}`}>{physicsReport.microParts.join(', ')} — 분실 대비 여분 +2개 컷 권장</p>
              </div>
            )}

            <div className={`p-3 rounded-xl border space-y-1.5 ${ui.subPanel}`}>
              <div className="font-extrabold">소재 원가 &amp; 권장 판매가</div>
              <div className="flex justify-between"><span>분리 색지 시트</span><b className="font-mono">{gundamSheets.length}장</b></div>
              <div className="flex justify-between"><span>무게중심 편차</span><b className="font-mono">{physicsReport.cogOffsetMm}mm</b></div>
              <div className="flex justify-between"><span>예상 재료 원가</span><b className="font-mono">{physicsReport.totalCost.toLocaleString()}원</b></div>
              <div className="flex justify-between text-[#C47B6A]"><span>권장 판매가</span><b className="font-mono">{physicsReport.recPrice.toLocaleString()}원</b></div>
            </div>
          </div>
        )}

        {rightTab === 'export' && (
          <div className="space-y-2.5">
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#C47B6A]">실루엣 스튜디오 양방향 출력</div>
              <button type="button" onClick={() => { if (!commercial.requireFeature('dxf_svg_export', '실루엣 1:1 DXF 내보내기')) return; triggerFileDownload(buildTopperSilhouetteDxf(doc, papersMap), `${doc.title.replace(/\s+/g, '_')}_SilhouetteBasic.dxf`, 'application/dxf'); }} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold cursor-pointer ${ui.btnActive}`}>
                실루엣 무료(Basic) DXF (1:1 mm)
              </button>
              <button type="button" onClick={() => triggerFileDownload(buildTopperExportSvg(doc, papersMap, { mirrorForBackCut: false, commercialState: commercial, showWeedingLines, regMarksOn }), `${doc.title.replace(/\s+/g, '_')}_SilhouettePro.svg`, 'image/svg+xml')} className={`w-full h-8 rounded-xl border text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                실루엣 유료·크리컷·일러스트 SVG
              </button>
              <button type="button" onClick={() => triggerFileDownload(buildTopperExportSvg(doc, papersMap, { mirrorForBackCut: true, cutLinesOnly: true, commercialState: commercial, showWeedingLines, regMarksOn }), `${doc.title.replace(/\s+/g, '_')}_MirrorBackCut.svg`, 'image/svg+xml')} className={`w-full h-8 rounded-xl border text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                호일·글리터 뒷면컷 반전 SVG
              </button>
            </div>
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#16A34A] dark:text-emerald-400">300×300 자동 네스팅 매트</span>
                <span className="font-mono text-[10px] font-bold">{autoNestingResult.fillPct}% 충진</span>
              </div>
              <div className={`text-[10.5px] font-mono ${ui.muted}`}>
                사용 높이 {autoNestingResult.usedHeightMm}mm · 종이 절약 {autoNestingResult.savedHeightMm}mm
              </div>
              <label className="block space-y-0.5 text-[10px]">
                <div className="flex justify-between"><span>파츠 간격 (Gap)</span><b className="font-mono">{nestGapMm}mm</b></div>
                <input type="range" min={2} max={10} step={1} value={nestGapMm} onChange={(e) => setNestGapMm(Number(e.target.value))} className="w-full" />
              </label>
              <div className="flex items-center gap-3 text-[10.5px] font-bold">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={showWeedingLines} onChange={(e) => setShowWeedingLines(e.target.checked)} />
                  <span>위딩 제초선</span>
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={regMarksOn} onChange={(e) => setRegMarksOn(e.target.checked)} />
                  <span>등록마크</span>
                </label>
              </div>
              <button type="button" onClick={handleDownloadNestedMatSvg} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold cursor-pointer ${ui.btnActive}`}>
                300×300 비즈니스 매트 SVG
              </button>
            </div>
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold">Ctee · 아이디어스 · 고객 시안 패키지</div>
              <button type="button" onClick={handleDownloadClientProofPng} className={`w-full h-[34px] rounded-xl border text-[11px] font-extrabold cursor-pointer ${ui.btn}`}>
                워터마크 고객 시안 확인서 PNG
              </button>
              <button type="button" onClick={handleOpenCteeManualPrint} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold cursor-pointer ${ui.btnActive}`}>
                Ctee/DIY 조립 매뉴얼 A4 PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <>
      <input ref={paperFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadCustomPaperPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={importSvgRef} type="file" accept=".svg,image/svg+xml" className="hidden" onChange={(e) => { handleImportSilhouetteSvg(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={photoToTopperRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handlePhotoToTopperUpload(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={photoPartRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleAddPhotoPart(e.target.files?.[0]); e.target.value = ''; }} />

      <AdaptiveStudioFrame
        containerRef={containerRef}
        mode={mode}
        isDark={isDark}
        accentColor="#C47B6A"
        bgClass={ui.bg}
        panelClass={ui.panel}
        borderClass={ui.border}
        btnClass={ui.btn}
        btnActiveClass={ui.btnActive}
        headerContent={headerContent}
        subBarContent={subBarContent}
        leftTitle="파츠 · 색지함"
        rightTitle="속성 · 검증 · 출력"
        leftPanel={leftPanel}
        rightPanel={rightPanel}
        mobileSheetActions={[
          { id: 'xray', label: 'X-Ray커팅', icon: Scissors, active: viewMode === 'xray', onClick: () => setViewMode((v) => (v === 'xray' ? 'cad' : 'xray')) },
          { id: 'gundam', label: '건담매트', icon: Layers, active: viewMode === 'gundam', onClick: () => setViewMode((v) => (v === 'gundam' ? '3d' : 'gundam')) },
          { id: 'proof', label: '고객시안', icon: ShieldCheck, onClick: handleDownloadClientProofPng }
        ]}
      >
        {/* 뷰포트 보조 컨트롤 바 */}
        <div className={`shrink-0 px-3 py-1.5 border-b flex items-center justify-between gap-2 text-[11px] overflow-x-auto no-sb ${ui.panel} ${ui.border}`}>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono font-bold">{doc.boardW}×{doc.boardH}mm</span>
            {(viewMode === 'cad' || viewMode === 'xray') && (
              <div className={`flex items-center p-0.5 rounded-lg border ${ui.subPanel}`}>
                {[
                  { id: 'select', label: '선택', icon: MousePointer2 },
                  { id: 'knife', label: '나이프2분할', icon: Scissors },
                  { id: 'sketch', label: '자유도형', icon: PenTool }
                ].map((tl) => {
                  const Icon = tl.icon;
                  return (
                    <button
                      key={tl.id}
                      type="button"
                      onClick={() => setCadTool(tl.id)}
                      className={`h-6 px-2 rounded-md text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${cadTool === tl.id ? ui.btnActive : ui.muted}`}
                    >
                      <Icon className="w-3 h-3" /> {tl.label}
                    </button>
                  );
                })}
              </div>
            )}
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={showWeedingLines} onChange={(e) => setShowWeedingLines(e.target.checked)} />
              <span className="font-bold text-emerald-700 dark:text-emerald-400">위딩선</span>
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={showStick} onChange={(e) => setShowStick(e.target.checked)} />
              <span className="font-bold">막대</span>
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={showContextBg} onChange={(e) => setShowContextBg(e.target.checked)} />
              <span className="font-bold">실물비율</span>
            </label>
            {(doc.genre === 'shaker' || doc.method === 'shaker_3d') && (
              <button type="button" onClick={() => setShakerSeed((s) => s + 1)} className={`h-[26px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
                <Sparkles className="w-3 h-3" /> 흔들기
              </button>
            )}
          </div>

          {viewMode === '3d' && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-bold text-[#C47B6A]">3D Z분해</span>
              <input type="range" min={0} max={100} value={explodePct} onChange={(e) => setExplodePct(Number(e.target.value))} className="w-20" />
              <span className="font-mono text-[10px]">{explodePct}%</span>
              <button type="button" onClick={() => setAutoRotate3D((v) => !v)} className={`h-6 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${autoRotate3D ? ui.btnActive : ui.btn}`}>360°</button>
            </div>
          )}

          {viewMode === 'gundam' && (
            <label className="inline-flex items-center gap-1 font-bold cursor-pointer shrink-0">
              <input type="checkbox" checked={mirrorBackCut} onChange={(e) => setMirrorBackCut(e.target.checked)} />
              <span>호일/글리터 뒷면컷 반전</span>
            </label>
          )}
        </div>

        {/* 메인 캔버스 / 건담 키트 뷰 */}
        <div className="flex-1 min-h-0 overflow-auto p-1.5 sm:p-4 flex items-center justify-center relative">
          {viewMode === 'blueprint' ? (
            <div className="w-full h-full flex flex-col gap-2.5 overflow-hidden">
              {/* 상단 평면도 4대 모드 전환 + 두께 조절 + 출력 바 */}
              <div className={`shrink-0 p-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${ui.panel} ${ui.border}`}>
                <div className="flex items-center gap-1 overflow-x-auto no-sb">
                  {[
                    { id: 'flat2d', label: '2D 평면 분리도' },
                    { id: 'assembly', label: '조립 단면도' },
                    { id: 'popup3d', label: '3D 팝업 전개도' },
                    { id: 'stack3d', label: '3D 사선 적층도' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setBpMode(m.id)}
                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer ${bpMode === m.id ? ui.btnActive : ui.btn}`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(bpMode === 'popup3d' || bpMode === 'stack3d') && (
                    <label className="inline-flex items-center gap-1.5 px-2 text-[10.5px] font-mono">
                      <span className={ui.muted}>적층 두께</span>
                      <input type="range" min={5} max={20} value={bpDepthPx} onChange={(e) => setBpDepthPx(Number(e.target.value))} className="w-16 accent-[#C47B6A]" />
                    </label>
                  )}
                  <button type="button" onClick={handleDownloadBlueprintPng} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                    <Download className="w-3.5 h-3.5" /> 도면 PNG
                  </button>
                  <button type="button" onClick={handlePrintBlueprintA4} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                    <Printer className="w-3.5 h-3.5" /> A4 인쇄
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!commercial.requireFeature('dxf_svg_export', '다층 분리 R12 DXF 내보내기')) return;
                      triggerFileDownload(buildAllLayersSeparatedDxf(doc, papersMap, imgCacheRef.current), `${(doc.title || 'topper').replace(/\s+/g, '_')}_SeparatedLayers_R12.dxf`, 'application/dxf');
                      notify('레이어 분리 다층 R12 DXF 저장 완료!');
                    }}
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}
                  >
                    <FileCode2 className="w-3.5 h-3.5" /> 다층 DXF<PlanLockPill featureKey="dxf_svg_export" />
                  </button>
                </div>
              </div>

              {/* 메인 2분할: 좌측 고해상도 평면도 뷰포트(줌/핀치) + 우측 분리 레이어별 개별 커팅 시트 */}
              <div className="flex-1 min-h-0 flex flex-col xl:flex-row gap-2.5 overflow-hidden">
                <div className="flex-1 min-h-[280px] rounded-2xl border overflow-hidden relative flex items-center justify-center bg-[#F8FBFC] dark:bg-[#0D131C]" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#D6E4EA' }}>
                  <ZoomableCanvasViewport isDark={isDark} accentColor="#C47B6A">
                    <canvas
                      ref={blueprintCanvasRef}
                      className="max-w-full max-h-full w-auto h-auto rounded-lg shadow-md"
                    />
                  </ZoomableCanvasViewport>
                </div>

                {/* 분리된 레이어별 개별 SVG 커팅 & 제작 가이드 패널 */}
                <div className={`xl:w-[252px] shrink-0 max-h-[190px] xl:max-h-full overflow-y-auto rounded-2xl border p-2.5 space-y-1.5 ${ui.panel} ${ui.border}`}>
                  <div className="flex items-center justify-between px-1 pb-1 border-b border-black/10 dark:border-white/10">
                    <span className="text-[11.5px] font-black">분리 레이어 ({blueprintLayers.length}층)</span>
                    <span className={`text-[10px] font-mono ${ui.muted}`}>개별 SVG 출력</span>
                  </div>
                  {blueprintLayers.map((ly) => {
                    const hl = bpHighlightLayerId === ly.id;
                    return (
                      <div
                        key={ly.id}
                        onClick={() => setBpHighlightLayerId((cur) => (cur === ly.id ? null : ly.id))}
                        className={`p-2 rounded-xl border transition-colors cursor-pointer space-y-1 ${hl ? 'border-sky-500 bg-sky-500/10' : `${ui.subPanel} ${ui.border}`}`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-3.5 h-3.5 rounded-sm border border-black/20 shrink-0" style={{ backgroundColor: ly.paperColor }} />
                            <span className="text-[11px] font-black truncate">{ly.code}: {ly.title.split('(')[0].trim()}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!commercial.requireFeature('dxf_svg_export', `${ly.code} 단독 커팅 SVG`)) return;
                              const wm = buildSvgWatermarkGroup(doc.boardW, doc.boardH, commercial);
                              triggerFileDownload(
                                buildSingleLayerCutSvg(doc, ly, papersMap, wm, imgCacheRef.current),
                                `${(doc.title || 'topper').replace(/\s+/g, '_')}_${ly.id}.svg`,
                                'image/svg+xml'
                              );
                              notify(`${ly.code} 단독 1:1 SVG 저장 완료`);
                            }}
                            className={`h-6 px-2 rounded-md border text-[9.5px] font-extrabold shrink-0 cursor-pointer ${ui.btn}`}
                          >
                            SVG
                          </button>
                        </div>
                        <div className={`text-[9.5px] truncate ${ui.muted}`}>{ly.subLabel}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : viewMode === '3d' ? (
            <div className="w-full h-full relative rounded-2xl border overflow-hidden shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E5DDD4' }}>
              <div ref={threeHostRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
              {threeStatus === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/35 text-white text-[12px] font-bold">
                  WebGL 3D 적층 토퍼 로딩 중...
                </div>
              )}
              <div className="absolute top-2.5 left-2.5 pointer-events-none">
                <span className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold backdrop-blur-sm ${ui.panel} ${ui.border}`}>
                  WebGL 3D · SDF 무톱니 Weld (+{doc.baseOffsetMm}mm) · 폼 {doc.foamMm}mm · 드래그 회전
                </span>
              </div>
            </div>
          ) : viewMode !== 'gundam' ? (
            <div className="w-full h-full flex items-center justify-center relative">
              <ZoomableCanvasViewport isDark={isDark} accentColor="#C47B6A">
                <canvas
                  ref={mainCanvasRef}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDropPartOnCanvas}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleSvgPointerMove}
                  onPointerUp={handleSvgPointerUp}
                  onPointerCancel={handleSvgPointerUp}
                  onPointerLeave={handleSvgPointerUp}
                  className={`w-full max-w-[760px] max-h-full aspect-[720/560] rounded-2xl border shadow-sm touch-none ${cadTool === 'select' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
                  style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E5DDD4' }}
                />
              </ZoomableCanvasViewport>
              <div className="absolute top-2.5 right-2.5 pointer-events-none">
                <span className={`px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold backdrop-blur-sm ${ui.panel} ${ui.border}`}>
                  {cadTool === 'knife' ? '나이프 분할: 파츠를 가로질러 드래그' : cadTool === 'sketch' ? '자유 도형: 드래그하여 닫힌 색지 생성' : '0.5mm 스냅 CAD · 드래그 배치'}
                </span>
              </div>
            </div>
          ) : (
            <div className="w-full h-full overflow-y-auto space-y-3 pr-1">
              <div className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${ui.panel} ${ui.border}`}>
                <div>
                  <div className="text-[13px] font-extrabold">건담 키트식 색지별 커팅 시트 ({gundamSheets.length}장) · 300×300 자동 네스팅</div>
                  <div className={`text-[11px] ${ui.muted}`}>실루엣 카메오 30×30cm 매트 · 충진율 {autoNestingResult.fillPct}% · 시트 절약 {autoNestingResult.savedHeightMm}mm</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={handleDownloadNestedMatSvg} className={`h-8 px-3 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${ui.btn}`}>
                    <Grid className="w-3.5 h-3.5 text-[#16A34A]" /> 자동네스팅 매트 SVG
                  </button>
                  <button type="button" onClick={handleOpenCteeManualPrint} className={`h-8 px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                    <Printer className="w-3.5 h-3.5" /> 건담 매뉴얼 A4 출력
                  </button>
                </div>
              </div>

              {autoNestingResult.placements.length > 0 && (
                <div className={`p-3 rounded-2xl border flex flex-wrap items-center gap-3 ${ui.panel} ${ui.border}`}>
                  <svg viewBox="0 0 300 300" className="w-40 h-40 rounded-xl border bg-white shrink-0">
                    <rect x="0" y="0" width="300" height="300" fill="#FFFFFF" />
                    <rect x="8" y="8" width="284" height={Math.max(10, autoNestingResult.usedHeightMm - 8)} fill="rgba(22,163,74,0.06)" stroke="#16A34A" strokeWidth="1" strokeDasharray="4 3" />
                    {autoNestingResult.placements.map((pl) => (
                      <g key={pl.id}>
                        <rect x={pl.packedX} y={pl.packedY} width={pl.packedW} height={pl.packedH} rx="3" fill={pl.color || '#F4C2C2'} fillOpacity="0.4" stroke={pl.overflow ? '#DC2626' : '#C47B6A'} strokeWidth="1.2" />
                        <text x={pl.packedX + pl.packedW / 2} y={pl.packedY + pl.packedH / 2 + 3} textAnchor="middle" fontSize="9" fontWeight="800" fill="#18181B">{(pl.name || '').slice(0, 5)}{pl.rot90 ? '↻' : ''}</text>
                      </g>
                    ))}
                  </svg>
                  <div className="flex-1 min-w-[200px] space-y-1 text-[11px]">
                    <div className="font-extrabold text-[#16A34A] dark:text-emerald-400">300×300mm 실루엣 비즈니스 자동 네스팅 실시간 배치</div>
                    <div className={`font-mono text-[10.5px] ${ui.muted}`}>
                      배치 파츠 {autoNestingResult.placements.length}개 · 자동 90° 회전 최적화 {autoNestingResult.placements.filter((x) => x.rot90).length}건
                    </div>
                    <div className={`font-mono text-[10.5px] ${ui.muted}`}>
                      매트 사용 높이: <b>{autoNestingResult.usedHeightMm}mm / 300mm</b> (여분 시트 {autoNestingResult.savedHeightMm}mm 절약)
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {autoNestingResult.placements.map((pl) => (
                        <span key={pl.id} className={`px-1.5 py-0.5 rounded border text-[9.5px] font-mono ${ui.subPanel}`}>
                          {pl.name} ({pl.packedW}×{pl.packedH}{pl.rot90 ? ' ↻' : ''})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                {gundamSheets.map((sheet) => {
                  const useMirror = mirrorBackCut && sheet.paper?.mirrorCut;
                  return (
                    <div key={sheet.sheetCode} className={`p-3.5 rounded-2xl border space-y-2.5 ${ui.panel} ${ui.border}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-nowrap shrink-0">
                          <span className="w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-mono font-black border border-black/15 shrink-0" style={{ backgroundColor: sheet.color, color: sheet.color === '#1B1A19' ? '#FFF' : '#111' }}>
                            {sheet.sheetCode}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[12px] font-extrabold truncate">{sheet.paper.name}</div>
                            <div className={`text-[10px] font-mono ${ui.muted}`}>
                              날 {sheet.paper.blade} · 강도 {sheet.paper.force} · 속도 {sheet.paper.speed} · {sheet.paper.passes}패스
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => triggerFileDownload(buildTopperExportSvg(doc, papersMap, { mirrorForBackCut: useMirror, cutLinesOnly: true, activeSheetPaperId: sheet.isBase ? doc.basePaperId : sheet.paper.id }), `${doc.title}_시트${sheet.sheetCode}${useMirror ? '_반전' : ''}.svg`, 'image/svg+xml')}
                          className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold shrink-0 cursor-pointer ${ui.btn}`}
                        >
                          시트 SVG
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {useMirror && <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-extrabold">뒷면커팅 자동 좌우반전</span>}
                        {sheet.items.map((it) => (
                          <span key={it.id} className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 ${ui.subPanel}`}>
                            <b className="font-mono text-[#C47B6A]">{it.code}</b>
                            <span>{it.name}</span>
                            <span className={`text-[9.5px] ${ui.muted}`}>({it.w}×{it.h}mm)</span>
                            {it.applyMode === 'transfer' && <span className="px-1 rounded bg-sky-500/15 text-sky-600 dark:text-sky-300 text-[9px]">보조시트</span>}
                            {it.applyMode === 'tweezer' && <span className="px-1 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[9px]">핀셋</span>}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </AdaptiveStudioFrame>
      {layerizeOpen && (
        <div className="fixed inset-0 z-[550] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setLayerizeOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-2xl rounded-3xl border p-5 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto ${ui.panel} ${ui.border}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-extrabold text-[#C47B6A] flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4" /> 사진 · 그림 → 다층 색지 토퍼 자동 분리 스튜디오
                </h3>
                <p className={`text-[11px] ${ui.muted}`}>배경을 스마트 삭제하고 색상을 K-Means로 분리해 실루엣 커팅 시트와 3D 적층 레이어로 즉시 변환합니다.</p>
              </div>
              <button type="button" onClick={() => setLayerizeOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
              <label className="space-y-1">
                <div className="flex justify-between font-bold"><span>분리할 색지 레이어 수</span><b className="font-mono text-[#C47B6A]">{layerizeCount}색 분리 (+흑지 베이스)</b></div>
                <input type="range" min={2} max={5} value={layerizeCount} onChange={(e) => setLayerizeCount(Number(e.target.value))} className="w-full" />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between font-bold"><span>배경 스마트 제거 감도</span><b className="font-mono">{layerizeTol}</b></div>
                <input type="range" min={10} max={85} value={layerizeTol} onChange={(e) => setLayerizeTol(Number(e.target.value))} className="w-full" />
              </label>
            </div>

            {layerizeBusy ? (
              <div className="py-10 text-center text-[12px] font-bold opacity-70">색지 레이어 자동 분리 중...</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {layerizeResult.layers.map((ly, idx) => (
                  <div key={ly.id} className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 ${ui.subPanel}`}>
                    <div className="w-full aspect-square rounded-xl border flex items-center justify-center p-1.5" style={{ background: 'repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%) 50% / 10px 10px' }}>
                      <img src={ly.imageUrl} alt={ly.name} className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold">
                      <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: ly.color }} />
                      <span>{idx + 1}층 색지</span>
                    </div>
                    <span className={`text-[9.5px] font-mono ${ui.muted}`}>{ly.color}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLayerizeOpen(false)} className={`h-9 px-4 rounded-xl border text-[11.5px] font-bold cursor-pointer ${ui.btn}`}>취소</button>
              <button type="button" disabled={layerizeBusy || !layerizeResult.layers.length} onClick={handleCommitPhotoTopperLayers} className={`h-9 px-5 rounded-xl text-[11.5px] font-extrabold cursor-pointer disabled:opacity-40 ${ui.btnActive}`}>
                {layerizeResult.layers.length}겹 토퍼 레이어 생성 &amp; 3D 확인
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
