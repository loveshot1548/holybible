// src/components/BlossomTopperBlueprintEngine.js
// Blossom Topper Pro v2 — 범용 다층 평면도 분리 레이아웃 · 조립 단면도 · 3D 팝업 전개도 · 3D 사선 적층도 · 웰드 실루엣 1:1 SVG/R12 DXF 엔진
import { drawRichTopperSubLayers } from './BlossomPhotorealAssets';
import { buildCurvedTextLayout } from './BlossomSilhouetteKernel';
import { buildTrueSilhouetteDxfR12, rdpSimplify } from './BlossomPrecisionVectorKernel';

// =====================================================================
// 1. 공통 파트 렌더러 (text · shape · poly · image 4종 전부 지원)
// =====================================================================
function drawTopperPartOnCtx(ctx, p, scale, papersMap = {}, opts = {}) {
  const { forceFill = null, strokeOnlyColor = null, strokeExtraPx = 0, shimmerAngle = 35, imgCache = {} } = opts;
  ctx.save();

  if (p.kind === 'text') {
    const fs = (Number(p.fontSize) || 18) * scale;
    ctx.font = `900 ${fs}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const fillCol = forceFill || p.color || papersMap[p.paperId]?.color || '#FFFFFF';
    const curveDeg = Number(p.curveDeg) || 0;
    const letterSp = Number(p.letterSpacing) || 0;

    const drawChar = (ch, x, y, rotDeg) => {
      ctx.save();
      ctx.translate(x * scale, y * scale);
      if (rotDeg) ctx.rotate((rotDeg * Math.PI) / 180);
      if (strokeExtraPx > 0 || strokeOnlyColor) {
        ctx.strokeStyle = strokeOnlyColor || forceFill || '#18181B';
        ctx.lineWidth = Math.max(2, strokeExtraPx);
        ctx.strokeText(ch, 0, 0);
      }
      if (!strokeOnlyColor) {
        ctx.fillStyle = fillCol;
        ctx.fillText(ch, 0, 0);
      }
      ctx.restore();
    };

    if (Math.abs(curveDeg) >= 4 || Math.abs(letterSp) >= 0.2) {
      const glyphs = buildCurvedTextLayout(
        p.text || '',
        p.x,
        p.y - (Number(p.fontSize) || 18) * 0.22,
        curveDeg,
        Number(p.fontSize) || 18,
        letterSp
      );
      glyphs.forEach((g) => drawChar(g.ch, g.x, g.y, (p.rot || 0) + g.rotDeg));
    } else {
      drawChar(p.text || '', p.x, p.y - (Number(p.fontSize) || 18) * 0.22, p.rot || 0);
    }
  } else if (p.kind === 'poly' && Array.isArray(p.nodes) && p.nodes.length >= 3) {
    ctx.beginPath();
    p.nodes.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x * scale, pt.y * scale);
      else ctx.lineTo(pt.x * scale, pt.y * scale);
    });
    ctx.closePath();
    if (strokeExtraPx > 0 || strokeOnlyColor) {
      ctx.strokeStyle = strokeOnlyColor || forceFill || '#18181B';
      ctx.lineWidth = Math.max(2, strokeExtraPx);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    if (!strokeOnlyColor) {
      ctx.fillStyle = forceFill || p.color || papersMap[p.paperId]?.color || '#F4C2C2';
      ctx.fill();
    }
  } else if (p.kind === 'image') {
    const x = (p.x || 0) * scale;
    const y = (p.y || 0) * scale;
    const w = Math.max(8, (p.w || 48) * scale);
    const h = Math.max(8, (p.h || 48) * scale);
    const im = p.imageUrl ? imgCache[p.imageUrl] : null;

    ctx.translate(x + w / 2, y + h / 2);
    if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
    ctx.translate(-w / 2, -h / 2);

    if (im && im.width > 0 && im.height > 0) {
      const r = Math.min(w / im.width, h / im.height);
      const dw = im.width * r;
      const dh = im.height * r;
      const ox = (w - dw) / 2;
      const oy = (h - dh) / 2;

      if (forceFill || strokeOnlyColor) {
        // 투명 PNG/누끼 이미지의 실제 알파 실루엣을 그대로 마스크 추출
        const mC = document.createElement('canvas');
        mC.width = Math.max(4, Math.ceil(w + 16));
        mC.height = Math.max(4, Math.ceil(h + 16));
        const mctx = mC.getContext('2d');
        mctx.drawImage(im, ox + 8, oy + 8, dw, dh);
        mctx.globalCompositeOperation = 'source-in';
        mctx.fillStyle = strokeOnlyColor || forceFill || '#18181B';
        mctx.fillRect(0, 0, mC.width, mC.height);

        if (strokeExtraPx > 0 || strokeOnlyColor) {
          const rad = Math.max(1.5, strokeExtraPx * 0.5);
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            ctx.drawImage(mC, -8 + Math.cos(a) * rad, -8 + Math.sin(a) * rad);
          }
        }
        if (!strokeOnlyColor) {
          ctx.drawImage(mC, -8, -8);
        }
      } else {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(im, ox, oy, dw, dh);
      }
    } else {
      // 이미지 로딩 전 안전 폴백 박스
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, 8);
      if (strokeExtraPx > 0 || strokeOnlyColor) {
        ctx.strokeStyle = strokeOnlyColor || forceFill || '#18181B';
        ctx.lineWidth = Math.max(2, strokeExtraPx);
        ctx.stroke();
      }
      if (!strokeOnlyColor) {
        ctx.fillStyle = forceFill || '#E2E8F0';
        ctx.fill();
      }
    }
  } else if (p.kind === 'shape') {
    const x = (p.x || 0) * scale;
    const y = (p.y || 0) * scale;
    const w = (p.w || 36) * scale;
    const h = (p.h || 36) * scale;
    ctx.translate(x + w / 2, y + h / 2);
    if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
    ctx.translate(-w / 2, -h / 2);

    if (forceFill || strokeOnlyColor) {
      if (p.path) {
        ctx.save();
        ctx.scale(w / 60, h / 60);
        const p2d = new Path2D(p.path);
        if (strokeExtraPx > 0 || strokeOnlyColor) {
          ctx.strokeStyle = strokeOnlyColor || forceFill || '#18181B';
          ctx.lineWidth = Math.max(1.5, strokeExtraPx / Math.max(0.2, Math.min(w, h) / 60));
          ctx.lineJoin = 'round';
          ctx.stroke(p2d);
        }
        if (!strokeOnlyColor) {
          ctx.fillStyle = forceFill || p.color || '#18181B';
          ctx.fill(p2d);
        }
        ctx.restore();
      } else {
        ctx.fillStyle = forceFill || '#18181B';
        ctx.beginPath();
        ctx.roundRect(0, 0, w, h, 8);
        ctx.fill();
      }
    } else if (p.subLayers && p.subLayers.length > 0) {
      drawRichTopperSubLayers(ctx, p, w, h, papersMap, shimmerAngle);
    } else if (p.path) {
      ctx.save();
      ctx.scale(w / 60, h / 60);
      ctx.fillStyle = p.color || papersMap[p.paperId]?.color || '#E89B8B';
      ctx.fill(new Path2D(p.path));
      ctx.restore();
    }
  }
  ctx.restore();
}

// 폴리곤 파츠의 실제 치수 계산
function getPartBoxMm(p) {
  if (p.kind === 'poly' && Array.isArray(p.nodes) && p.nodes.length >= 2) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    p.nodes.forEach((pt) => {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    });
    return { x: minX, y: minY, w: Math.max(10, maxX - minX), h: Math.max(10, maxY - minY) };
  }
  return { x: p.x || 0, y: p.y || 0, w: Math.max(12, p.w || 36), h: Math.max(12, p.h || 36) };
}

// 폴리곤 파츠를 원점(0,0) 기준으로 정규화 (분리 파츠 카드 렌더링용)
function normalizePartToOrigin(p) {
  if (p.kind === 'poly' && Array.isArray(p.nodes) && p.nodes.length >= 3) {
    const b = getPartBoxMm(p);
    return { ...p, nodes: p.nodes.map((pt) => ({ x: pt.x - b.x, y: pt.y - b.y })), rot: 0 };
  }
  return { ...p, x: 0, y: 0, rot: 0 };
}

// =====================================================================
// 2. 통합 외곽 웰드 실루엣 캔버스 생성 (Layer 1 Base / Layer 2 Outline 공용)
// =====================================================================
function buildDilatedSilhouetteCanvas(parts, bw, bh, scale, padMm, fillHex, strokeHex = '#2A2522', strokeW = 1.6, papersMap = {}, imgCache = {}) {
  const marginPx = Math.ceil((padMm + 8) * scale);
  const cw = Math.ceil(bw * scale + marginPx * 2);
  const ch = Math.ceil(bh * scale + marginPx * 2);
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d');

  if (!parts || parts.length === 0) {
    return { canvas: c, marginPx, cw, ch };
  }

  // 1) 알파 마스크용 원본 렌더 (text · shape · poly · image 전부 통합)
  const src = document.createElement('canvas');
  src.width = cw;
  src.height = ch;
  const sctx = src.getContext('2d');
  sctx.save();
  sctx.translate(marginPx, marginPx);
  parts.forEach((p) => {
    drawTopperPartOnCtx(sctx, p, scale, papersMap, {
      forceFill: '#000000',
      strokeExtraPx: Math.max(2, scale * 1.4),
      imgCache
    });
  });
  sctx.restore();

  // 2) 원형 반경 padMm 팽창 (Minkowski 팽창 -> 부드러운 라운드 웰드)
  const radPx = Math.max(1, padMm * scale);
  const ring = document.createElement('canvas');
  ring.width = cw;
  ring.height = ch;
  const rctx = ring.getContext('2d');
  const steps = 28;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    rctx.drawImage(src, Math.cos(a) * radPx, Math.sin(a) * radPx);
  }
  rctx.drawImage(src, 0, 0);

  // 3) 외곽선 테두리
  if (strokeHex && strokeW > 0) {
    const outC = document.createElement('canvas');
    outC.width = cw;
    outC.height = ch;
    const octx = outC.getContext('2d');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      octx.drawImage(ring, Math.cos(a) * strokeW, Math.sin(a) * strokeW);
    }
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = strokeHex;
    octx.fillRect(0, 0, cw, ch);
    ctx.drawImage(outC, 0, 0);
  }

  // 4) 색지 색상 채우기
  const fillC = document.createElement('canvas');
  fillC.width = cw;
  fillC.height = ch;
  const fctx = fillC.getContext('2d');
  fctx.drawImage(ring, 0, 0);
  fctx.globalCompositeOperation = 'source-in';
  fctx.fillStyle = fillHex;
  fctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(fillC, 0, 0);

  return { canvas: c, marginPx, cw, ch };
}

// =====================================================================
// 2-B. 알파 실루엣 캔버스 -> 진짜 단일 웰드 외곽 벡터 폴리곤 추적 (Marching Squares)
//      (Base / Black Outline / Text Background 레이어의 1:1 SVG · R12 DXF 실커팅선 출력용)
// =====================================================================
function traceCanvasAlphaContoursMm(canvas, marginPx, scale) {
  if (!canvas || !canvas.width || !canvas.height) return [];
  const w = canvas.width;
  const h = canvas.height;
  const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) mask[i] = data[i * 4 + 3] > 90 ? 1 : 0;

  const segs = [];
  const get = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? mask[y * w + x] : 0);

  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const code = (get(x, y) << 3) | (get(x + 1, y) << 2) | (get(x + 1, y + 1) << 1) | get(x, y + 1);
      if (code === 0 || code === 15) continue;
      const top = [x + 0.5, y];
      const right = [x + 1, y + 0.5];
      const bottom = [x + 0.5, y + 1];
      const left = [x, y + 0.5];
      switch (code) {
        case 1: segs.push([left, bottom]); break;
        case 2: segs.push([bottom, right]); break;
        case 3: segs.push([left, right]); break;
        case 4: segs.push([top, right]); break;
        case 5: segs.push([left, top], [bottom, right]); break;
        case 6: segs.push([top, bottom]); break;
        case 7: segs.push([left, top]); break;
        case 8: segs.push([top, left]); break;
        case 9: segs.push([top, bottom]); break;
        case 10: segs.push([top, right], [left, bottom]); break;
        case 11: segs.push([top, right]); break;
        case 12: segs.push([right, left]); break;
        case 13: segs.push([bottom, right]); break;
        case 14: segs.push([left, bottom]); break;
        default: break;
      }
    }
  }

  const keyOf = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const adj = new Map();
  segs.forEach((s, idx) => {
    const k1 = keyOf(s[0]);
    const k2 = keyOf(s[1]);
    if (!adj.has(k1)) adj.set(k1, []);
    if (!adj.has(k2)) adj.set(k2, []);
    adj.get(k1).push({ idx, other: s[1], otherKey: k2 });
    adj.get(k2).push({ idx, other: s[0], otherKey: k1 });
  });

  const used = new Uint8Array(segs.length);
  const loops = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const lp = [{ x: segs[i][0][0], y: segs[i][0][1] }, { x: segs[i][1][0], y: segs[i][1][1] }];
    let curKey = keyOf(segs[i][1]);
    let guard = 0;
    while (guard++ < 20000) {
      const list = adj.get(curKey) || [];
      const nxt = list.find((e) => !used[e.idx]);
      if (!nxt) break;
      used[nxt.idx] = 1;
      lp.push({ x: nxt.other[0], y: nxt.other[1] });
      curKey = nxt.otherKey;
    }
    if (lp.length >= 6) {
      const mmPts = lp.map((pt) => ({
        x: Number(((pt.x - marginPx) / scale).toFixed(2)),
        y: Number(((pt.y - marginPx) / scale).toFixed(2))
      }));
      const simp = rdpSimplify(mmPts, Math.max(0.45, 0.9 / scale));
      if (simp.length >= 3) loops.push(simp);
    }
  }
  return loops.sort((a, b) => b.length - a.length);
}

// =====================================================================
// 3. 토퍼 다층 레이어 자동 분해기 (개수 제한 0% — 모든 텍스트·도형·자유도형·사진 파츠 자동 분리!)
// =====================================================================
export function extractTopperBlueprintLayers(doc, papersMap = {}) {
  const parts = Array.isArray(doc?.parts) ? doc.parts : [];
  const basePaper = papersMap[doc?.basePaperId] || { name: '흑지 350g (베이스)', color: doc?.baseColor || '#1B1A19', blade: 6, force: 28 };
  const baseOffset = Math.max(2.5, Number(doc?.baseOffsetMm) || 5.0);
  const textParts = parts.filter((p) => p.kind === 'text');
  const decorParts = parts.filter((p) => p.kind !== 'text');

  const layers = [];

  // Layer 1: 전체 통합 베이스 (Base Layer)
  layers.push({
    id: 'layer_1_base',
    index: 1,
    code: 'Layer 1',
    title: 'Base (전체 통합 베이스)',
    subLabel: `${basePaper.name} · +${(baseOffset + 2.2).toFixed(1)}mm 외곽 웰드`,
    paperColor: doc?.baseColor === '#1B1A19' || doc?.baseColor === '#161618' ? '#F3E5D0' : (doc?.baseColor || '#F5E7CE'),
    realCutColor: doc?.baseColor || '#1B1A19',
    kind: 'base_weld',
    offsetMm: baseOffset + 2.2,
    parts,
    note: '실선 따라 커팅 · 최하단 지지 판재'
  });

  // Layer 2: 검정 아웃라인 (Black Outline)
  layers.push({
    id: 'layer_2_outline',
    index: 2,
    code: 'Layer 2',
    title: 'Black Outline (검정 외곽선)',
    subLabel: `흑지 350g · +${Math.max(2.2, baseOffset - 1.2).toFixed(1)}mm 웰드`,
    paperColor: '#1E1D1C',
    realCutColor: '#1E1D1C',
    kind: 'outline_weld',
    offsetMm: Math.max(2.2, baseOffset - 1.2),
    parts,
    note: 'Layer 1 위 중앙 정렬 · 폼테이프 부착'
  });

  // Layer 3~4: 문구 배경 & 문구 글자 (문구가 있을 때)
  if (textParts.length > 0) {
    layers.push({
      id: 'layer_3_text_bg',
      index: layers.length + 1,
      code: `Layer ${layers.length + 1}`,
      title: 'Text Background (문구 포인트 배경)',
      subLabel: `포인트 색지 250g · 문구 ${textParts.length}줄 웰드`,
      paperColor: textParts[0]?.color || '#F7B7C5',
      realCutColor: textParts[0]?.color || '#F7B7C5',
      kind: 'text_bg',
      offsetMm: 2.4,
      parts: textParts,
      note: '검정 외곽선 위로 컬러 포인트 적층'
    });

    layers.push({
      id: 'layer_4_text_chars',
      index: layers.length + 1,
      code: `Layer ${layers.length + 1}`,
      title: 'Text Characters (메인 글자 커팅)',
      subLabel: `보조시트 전사 · 글자 ${textParts.length}개`,
      paperColor: '#FFFFFF',
      realCutColor: '#FFFFFF',
      kind: 'text_chars',
      offsetMm: 0,
      parts: textParts,
      note: '트랜스퍼 시트로 간격 유지 부착'
    });
  }

  // Layer 5~N: 모든 캐릭터·장식·사진·자유도형 파츠 누락 없이 개별 분리!
  decorParts.forEach((dp) => {
    const pSpec = papersMap[dp.paperId] || { name: dp.kind === 'image' ? '인쇄 후 커팅 (Print & Cut)' : '컬러 카드스톡 250g', color: dp.color || '#F4C2C2' };
    const box = getPartBoxMm(dp);
    layers.push({
      id: `layer_part_${dp.id}`,
      index: layers.length + 1,
      code: `Layer ${layers.length + 1}`,
      title: `${dp.name || (dp.kind === 'image' ? '이미지 파츠' : '장식 파츠')}`,
      subLabel: `${pSpec.name} · ${Math.round(box.w)}×${Math.round(box.h)}mm`,
      paperColor: dp.kind === 'image' ? '#E0F2FE' : (dp.color || pSpec.color || '#F4C2C2'),
      realCutColor: dp.color || pSpec.color || '#F4C2C2',
      kind: 'single_part',
      offsetMm: dp.kind === 'image' ? 2.0 : 0,
      parts: [dp],
      note: dp.kind === 'image' ? '인쇄 후 외곽선 커팅 · 3D 폼테이프 부착' : '실선 따라 커팅 · 3D 폼테이프 입체 부착'
    });
  });

  // 마지막 레이어: Support Stick (지지 막대)
  if (doc?.stickType !== 'none') {
    const isDouble = doc?.stickType === 'acrylic_double';
    layers.push({
      id: 'layer_stick',
      index: layers.length + 1,
      code: `Layer ${layers.length + 1}`,
      title: isDouble ? 'Support Sticks (아크릴 막대 2EA)' : 'Support Stick (투명 아크릴 막대)',
      subLabel: `Ø4mm × ${doc?.stickLenMm || 150}mm · 후면 글루건 접착`,
      paperColor: '#E2E8F0',
      realCutColor: '#E2E8F0',
      kind: 'stick',
      offsetMm: 0,
      parts: [],
      note: 'Layer 1 뒷면 하단 25mm 겹쳐 부착'
    });
  }

  return layers;
}

// =====================================================================
// 4. 공학 청사진 모눈 그리드 & 눈금자 / 지시선 / 치수선 / 완성 스프라이트
// =====================================================================
function drawBlueprintGridSheet(ctx, W, H, opts = {}) {
  const { dark = false, padX = 46, padY = 42, gridStep = 18 } = opts;
  ctx.fillStyle = dark ? '#0D131C' : '#F8FBFC';
  ctx.fillRect(0, 0, W, H);

  const x0 = padX, y0 = padY, x1 = W - padX, y1 = H - padY;
  ctx.strokeStyle = dark ? 'rgba(56,189,248,0.08)' : 'rgba(56,148,186,0.12)';
  ctx.lineWidth = 0.7;
  for (let x = x0; x <= x1; x += gridStep) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); }
  for (let y = y0; y <= y1; y += gridStep) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }

  ctx.strokeStyle = dark ? 'rgba(56,189,248,0.18)' : 'rgba(42,126,164,0.24)';
  ctx.lineWidth = 1.0;
  for (let x = x0; x <= x1; x += gridStep * 4) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); }
  for (let y = y0; y <= y1; y += gridStep * 4) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }

  ctx.strokeStyle = dark ? 'rgba(56,189,248,0.35)' : 'rgba(34,112,148,0.45)';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);

  ctx.fillStyle = dark ? '#7DD3FC' : '#2C6F8C';
  ctx.font = '600 9px monospace';
  ctx.textAlign = 'center';
  let mm = 0;
  for (let x = x0; x <= x1; x += gridStep * 4) {
    ctx.fillText(String(mm), x, y0 - 7);
    ctx.fillText(String(mm), x, y1 + 14);
    mm += 20;
  }
  ctx.textAlign = 'right';
  mm = 0;
  for (let y = y0; y <= y1; y += gridStep * 4) {
    ctx.fillText(String(mm), x0 - 7, y + 3);
    mm += 20;
  }
  ctx.textAlign = 'left';
}

function drawEmptyBlueprintHint(ctx, W, H, dark = false) {
  ctx.save();
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)';
  ctx.strokeStyle = dark ? 'rgba(125,211,252,0.35)' : 'rgba(30,95,123,0.35)';
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.roundRect(W / 2 - 240, H / 2 - 58, 480, 116, 16);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = dark ? '#E2E8F0' : '#0F172A';
  ctx.font = '800 16px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('배치된 토퍼 문구·파츠가 없습니다', W / 2, H / 2 - 10);
  ctx.fillStyle = dark ? '#94A3B8' : '#475569';
  ctx.font = '600 12px Pretendard, sans-serif';
  ctx.fillText('[1. 2D CAD]에서 문구·파츠·사진을 추가하거나 프리셋을 선택하면 자동 분리됩니다', W / 2, H / 2 + 20);
  ctx.restore();
}

function drawCadCallout(ctx, anchorX, anchorY, labelX, labelY, title, sub = '', alignRight = true, dark = false) {
  ctx.save();
  const lineCol = dark ? '#94A3B8' : '#334155';
  const txtCol = dark ? '#F1F5F9' : '#0F172A';
  const subCol = dark ? '#7DD3FC' : '#2B6E8C';

  ctx.fillStyle = lineCol;
  ctx.beginPath();
  ctx.arc(anchorX, anchorY, 3, 0, Math.PI * 2);
  ctx.fill();

  const textW = 166;
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY);
  if (alignRight) {
    ctx.lineTo(labelX - 10, labelY);
    ctx.lineTo(labelX + textW, labelY);
  } else {
    ctx.lineTo(labelX + 10, labelY);
    ctx.lineTo(labelX - textW, labelY);
  }
  ctx.stroke();

  ctx.textAlign = alignRight ? 'left' : 'right';
  ctx.fillStyle = txtCol;
  ctx.font = '800 12px Pretendard, sans-serif';
  ctx.fillText(String(title || '').slice(0, 22), alignRight ? labelX : labelX - 4, labelY - 6);

  if (sub) {
    ctx.fillStyle = subCol;
    ctx.font = '600 9.5px Pretendard, sans-serif';
    ctx.fillText(String(sub || '').slice(0, 28), alignRight ? labelX : labelX - 4, labelY + 12);
  }
  ctx.restore();
}

function drawDimensionLine(ctx, x1, y1, x2, y2, label, dark = false) {
  ctx.save();
  const col = dark ? '#7DD3FC' : '#1E5F7B';
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const ang = Math.atan2(y2 - y1, x2 - x1);
  const drawHead = (x, y, a) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(a - 0.4) * 6, y - Math.sin(a - 0.4) * 6);
    ctx.lineTo(x - Math.cos(a + 0.4) * 6, y - Math.sin(a + 0.4) * 6);
    ctx.closePath();
    ctx.fill();
  };
  drawHead(x1, y1, ang + Math.PI);
  drawHead(x2, y2, ang);

  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  ctx.fillStyle = dark ? '#0D131C' : '#F8FBFC';
  ctx.fillRect(mx - 28, my - 8, 56, 16);
  ctx.fillStyle = col;
  ctx.font = '700 10.5px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, mx, my);
  ctx.restore();
}

function buildAssembledTopperCanvas(doc, papersMap, scale = 3.0, imgCache = {}) {
  const bw = doc.boardW || 165;
  const bh = doc.boardH || 138;
  const baseOffset = Math.max(2.5, Number(doc.baseOffsetMm) || 5.0);
  const marginPx = Math.ceil((baseOffset + 10) * scale);
  const cw = Math.ceil(bw * scale + marginPx * 2);
  const ch = Math.ceil(bh * scale + marginPx * 2);
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d');

  if (!doc.parts || doc.parts.length === 0) {
    return { canvas: c, cw, ch, marginPx };
  }

  const baseSil = buildDilatedSilhouetteCanvas(
    doc.parts,
    bw,
    bh,
    scale,
    baseOffset + 1.8,
    doc.baseColor === '#1B1A19' ? '#F8EFE2' : (doc.baseColor || '#F8EFE2'),
    '#27272A',
    1.6,
    papersMap,
    imgCache
  );
  ctx.drawImage(baseSil.canvas, (cw - baseSil.cw) / 2, (ch - baseSil.ch) / 2);

  const outSil = buildDilatedSilhouetteCanvas(
    doc.parts,
    bw,
    bh,
    scale,
    Math.max(1.8, baseOffset - 1.4),
    '#18181B',
    '#18181B',
    0,
    papersMap,
    imgCache
  );
  ctx.drawImage(outSil.canvas, (cw - outSil.cw) / 2, (ch - outSil.ch) / 2);

  ctx.save();
  ctx.translate(marginPx, marginPx);
  const sorted = [...doc.parts].sort((a, b) => (a.layerIdx || 2) - (b.layerIdx || 2));
  sorted.forEach((p) => {
    if (p.kind === 'text') {
      drawTopperPartOnCtx(ctx, p, scale, papersMap, { strokeOnlyColor: '#18181B', strokeExtraPx: Math.max(4, scale * 2.2), imgCache });
    } else if (p.kind === 'image') {
      drawTopperPartOnCtx(ctx, p, scale, papersMap, { strokeOnlyColor: '#FFFFFF', strokeExtraPx: Math.max(4, scale * 2.0), imgCache });
    }
    drawTopperPartOnCtx(ctx, p, scale, papersMap, { shimmerAngle: 38, imgCache });
  });
  ctx.restore();

  return { canvas: c, cw, ch, marginPx };
}

// =====================================================================
// 5. [모드 A] 2D 평면 분리도 (모든 파츠 개수에 따라 다중 행 자동 확장)
// =====================================================================
export function renderTopperBlueprintFlat2D(canvas, doc, papersMap = {}, opts = {}) {
  if (!canvas || !doc) return;
  const { isDark = false, highlightLayerId = null, imgCache = {} } = opts;
  const layers = extractTopperBlueprintLayers(doc, papersMap);
  const partLayers = layers.filter((l) => l.kind === 'single_part');
  const colsPerRow = 4;
  const partRows = Math.max(1, Math.ceil(partLayers.length / colsPerRow));
  const extraH = Math.max(0, partRows - 1) * 165;

  const W = 900;
  const H = 1220 + extraH;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  drawBlueprintGridSheet(ctx, W, H, { dark: isDark, padX: 46, padY: 42, gridStep: 18 });

  const bw = doc.boardW || 165;
  const bh = doc.boardH || 138;
  ctx.fillStyle = isDark ? '#7DD3FC' : '#1E5F7B';
  ctx.font = '800 11px monospace';
  ctx.fillText(`BLOSSOM TOPPER CAD · ${doc.title || '토퍼'} (${bw}×${bh}mm · ${layers.length} LAYERS)`, 60, 68);

  if (!doc.parts || doc.parts.length === 0) {
    drawEmptyBlueprintHint(ctx, W, H, isDark);
    return;
  }

  const scale = Math.min(2.55, 420 / Math.max(100, bw), 240 / Math.max(90, bh));
  const artCx = 365;
  const labelColX = 640;

  // [섹션 1] 최상단: Layer 1 Base 통합 웰드 실루엣
  const baseLayer = layers[0];
  const baseY = 195;
  const baseSil = buildDilatedSilhouetteCanvas(doc.parts, bw, bh, scale, baseLayer.offsetMm, '#F2DFC4', '#4A3F35', 2.0, papersMap, imgCache);
  ctx.save();
  ctx.shadowColor = highlightLayerId === baseLayer.id ? '#0EA5E9' : 'rgba(0,0,0,0.08)';
  ctx.shadowBlur = highlightLayerId === baseLayer.id ? 18 : 10;
  ctx.shadowOffsetY = highlightLayerId === baseLayer.id ? 0 : 4;
  ctx.drawImage(baseSil.canvas, artCx - baseSil.cw / 2, baseY - baseSil.ch / 2);
  ctx.restore();

  drawCadCallout(ctx, artCx + baseSil.cw * 0.36, baseY - 34, labelColX, baseY - 34, 'Layer 1: Base', baseLayer.subLabel, true, isDark);
  drawCadCallout(ctx, artCx + baseSil.cw * 0.34, baseY + 46, labelColX, baseY + 52, 'Layer 2: Black Outline', layers[1]?.subLabel || '흑지 350g 외곽선', true, isDark);

  ctx.fillStyle = isDark ? '#7DD3FC' : '#256D8C';
  ctx.font = '600 10px Pretendard, sans-serif';
  ctx.fillText('실선 따라 커팅 (Cut along solid line)', 64, baseY + 94);

  // [섹션 2] 중앙: 완성 조립도
  const midY = 530;
  const assembled = buildAssembledTopperCanvas(doc, papersMap, scale, imgCache);
  ctx.save();
  ctx.shadowColor = 'rgba(20,16,12,0.16)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.drawImage(assembled.canvas, artCx - assembled.cw / 2, midY - assembled.ch / 2);
  ctx.restore();

  drawDimensionLine(ctx, artCx - (bw * scale) / 2, midY - assembled.ch / 2 - 14, artCx + (bw * scale) / 2, midY - assembled.ch / 2 - 14, `W ${bw}mm`, isDark);

  const l3 = layers.find((l) => l.kind === 'text_bg');
  const l4 = layers.find((l) => l.kind === 'text_chars');
  if (l3) drawCadCallout(ctx, artCx + assembled.cw * 0.34, midY - 44, labelColX, midY - 44, `${l3.code}: Text Background`, l3.subLabel, true, isDark);
  if (l4) drawCadCallout(ctx, artCx + assembled.cw * 0.34, midY + 26, labelColX, midY + 26, `${l4.code}: Text Characters`, l4.subLabel, true, isDark);

  // [섹션 3] 하단: 모든 분리 파츠 다중 행 자동 배치 (개수 제한 없음!)
  const partsStartY = 825;
  if (partLayers.length > 0) {
    const rowStepY = 165;
    const calloutStartY = 740;
    const calloutStep = Math.min(44, Math.max(28, (partRows * rowStepY + 60) / Math.max(1, partLayers.length)));

    partLayers.forEach((pl, idx) => {
      const dp = pl.parts[0];
      const rowIdx = Math.floor(idx / colsPerRow);
      const colIdx = idx % colsPerRow;
      const itemsInRow = Math.min(colsPerRow, partLayers.length - rowIdx * colsPerRow);
      const slotW = Math.min(148, 520 / Math.max(1, itemsInRow));
      const startX = artCx - ((itemsInRow - 1) * slotW) / 2;
      const cx = startX + colIdx * slotW;
      const cy = partsStartY + rowIdx * rowStepY;

      const box = getPartBoxMm(dp);
      const boxS = Math.min(112, slotW * 0.78);
      const ps = Math.min(boxS / box.w, boxS / box.h);

      ctx.save();
      ctx.translate(cx - (box.w * ps) / 2, cy - (box.h * ps) / 2);
      if (highlightLayerId === pl.id) {
        ctx.strokeStyle = '#0EA5E9';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(-8, -8, box.w * ps + 16, box.h * ps + 16);
        ctx.setLineDash([]);
      }
      ctx.shadowColor = 'rgba(0,0,0,0.14)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      const normPart = normalizePartToOrigin(dp);
      drawTopperPartOnCtx(ctx, normPart, ps, papersMap, {
        strokeOnlyColor: dp.kind === 'image' ? '#FFFFFF' : '#1E1D1C',
        strokeExtraPx: 5.5,
        imgCache
      });
      drawTopperPartOnCtx(ctx, normPart, ps, papersMap, { shimmerAngle: 35, imgCache });
      ctx.restore();

      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '700 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${pl.code} · ${Math.round(box.w)}×${Math.round(box.h)}mm`, cx, cy + (box.h * ps) / 2 + 16);
      ctx.textAlign = 'left';

      const ly = calloutStartY + idx * calloutStep;
      drawCadCallout(ctx, cx + (box.w * ps) / 2 - 4, cy, labelColX, ly, `${pl.code}: ${pl.title}`, pl.subLabel, true, isDark);
    });
  }

  // [섹션 4] 최하단: Support Stick
  const stickLayer = layers.find((l) => l.kind === 'stick');
  if (stickLayer) {
    const sy = H - 205;
    const stickH = 120;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(artCx - 5, sy, 10, stickH, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#0EA5E9';
    ctx.setLineDash([3, 2]);
    ctx.strokeRect(artCx - 8, sy, 16, 28);
    ctx.setLineDash([]);
    ctx.restore();

    drawCadCallout(ctx, artCx + 8, sy + 52, labelColX, sy + 52, `${stickLayer.code}: Support Stick`, stickLayer.subLabel, true, isDark);
  }

  // 우하단 공학 표제란
  const tbX = 610, tbY = H - 114, tbW = 224, tbH = 56;
  ctx.fillStyle = isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = isDark ? '#38BDF8' : '#2C6F8C';
  ctx.lineWidth = 1.1;
  ctx.fillRect(tbX, tbY, tbW, tbH);
  ctx.strokeRect(tbX, tbY, tbW, tbH);
  ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
  ctx.font = '800 10.5px Pretendard, sans-serif';
  ctx.fillText(`BLOSSOM TOPPER BLUEPRINT`, tbX + 10, tbY + 18);
  ctx.fillStyle = isDark ? '#7DD3FC' : '#2C6F8C';
  ctx.font = '600 9.5px monospace';
  ctx.fillText(`SIZE: ${bw}×${bh}mm  |  LAYERS: ${layers.length}  |  FOAM: ${doc.foamMm || 1.5}mm`, tbX + 10, tbY + 34);
  ctx.fillText(`SCALE 1:1 MM  ·  @blossom_topper_`, tbX + 10, tbY + 48);
}

// =====================================================================
// 6. [모드 B] 조립 단면도 & 정렬 가이드
// =====================================================================
export function renderTopperAssemblyDiagram(canvas, doc, papersMap = {}, opts = {}) {
  if (!canvas || !doc) return;
  const { isDark = false, imgCache = {} } = opts;
  const W = 980, H = 760;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = isDark ? '#0F141B' : '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.14)' : 'rgba(56,148,186,0.20)';
  ctx.lineWidth = 0.8;
  [120, 260, 490, 720, 860].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x, H - 24); ctx.stroke(); });
  [90, 220, 380, 560, 660].forEach((y) => { ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(W - 24, y); ctx.stroke(); });

  if (!doc.parts || doc.parts.length === 0) {
    drawEmptyBlueprintHint(ctx, W, H, isDark);
    return;
  }

  const layers = extractTopperBlueprintLayers(doc, papersMap);
  const bw = doc.boardW || 165;
  const bh = doc.boardH || 138;
  const scale = Math.min(3.1, 480 / Math.max(100, bw), 390 / Math.max(90, bh));
  const cx = W * 0.48;
  const cy = H * 0.47;

  if (doc.stickType !== 'none') {
    ctx.save();
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(cx - 5, cy + (bh * scale) / 2 - 20, 10, 130, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawCadCallout(ctx, cx + 6, cy + (bh * scale) / 2 + 65, cx + 80, cy + (bh * scale) / 2 + 65, 'Support Stick', `Ø4×${doc.stickLenMm || 150}mm 아크릴 막대`, true, isDark);
  }

  const baseSil = buildDilatedSilhouetteCanvas(doc.parts, bw, bh, scale, (doc.baseOffsetMm || 5) + 2.5, '#FFFFFF', '#475569', 1.8, papersMap, imgCache);
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.12)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.drawImage(baseSil.canvas, cx - baseSil.cw / 2 - 8, cy - baseSil.ch / 2 + 8);
  ctx.restore();

  const midSil = buildDilatedSilhouetteCanvas(doc.parts, bw, bh, scale, doc.baseOffsetMm || 5, '#FEF3C7', '#92400E', 1.2, papersMap, imgCache);
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.drawImage(midSil.canvas, cx - midSil.cw / 2 + 6, cy - midSil.ch / 2 - 6);
  ctx.restore();

  const assembled = buildAssembledTopperCanvas(doc, papersMap, scale, imgCache);
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.18)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.drawImage(assembled.canvas, cx - assembled.cw / 2, cy - assembled.ch / 2);
  ctx.restore();

  const leftEdge = cx - (bw * scale) / 2 - 36;
  drawDimensionLine(ctx, leftEdge, cy - (bh * scale) / 2, leftEdge, cy + (bh * scale) / 2, `H ${bh}mm`, isDark);
  drawDimensionLine(ctx, cx - (bw * scale) / 2, cy - (bh * scale) / 2 - 32, cx + (bw * scale) / 2, cy - (bh * scale) / 2 - 32, `W ${bw}mm`, isDark);

  drawCadCallout(ctx, cx - (bw * scale) * 0.44, cy + 16, 178, cy - 10, layers[0]?.code || 'Base Layer', layers[0]?.subLabel || '350g 베이스', false, isDark);

  const rightX = 768;
  const rightLayers = layers.filter((l) => l.kind !== 'base_weld' && l.kind !== 'stick');
  const stepY = Math.min(110, Math.max(46, 480 / Math.max(1, rightLayers.length)));
  rightLayers.forEach((ly, i) => {
    const yy = 120 + i * stepY;
    drawCadCallout(ctx, cx + (bw * scale) * 0.36, Math.min(H - 120, yy + 10), rightX, yy, ly.code, ly.title, true, isDark);
  });
}

// =====================================================================
// 7. [모드 C] 3D 팝업 입체 전개도 (모든 파츠 자동 배치 · 이미지 파츠 압출 지원)
// =====================================================================
export function renderTopperPopupExploded3D(canvas, doc, papersMap = {}, opts = {}) {
  if (!canvas || !doc) return;
  const { depthPx = 12, imgCache = {} } = opts;
  const W = 940, H = 760;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(1, '#F1F3F5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // L자형 입체 그리드 보드
  const wallX = 250, wallY = 36, wallW = 540, wallH = 490;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.14)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 10;
  ctx.fillStyle = '#F7FBFC';
  ctx.fillRect(wallX, wallY, wallW, wallH);
  ctx.restore();
  ctx.strokeStyle = '#C9DCE4';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(wallX, wallY, wallW, wallH);

  ctx.strokeStyle = 'rgba(56,148,186,0.16)';
  ctx.lineWidth = 0.7;
  for (let x = wallX; x <= wallX + wallW; x += 18) { ctx.beginPath(); ctx.moveTo(x, wallY); ctx.lineTo(x, wallY + wallH); ctx.stroke(); }
  for (let y = wallY; y <= wallY + wallH; y += 18) { ctx.beginPath(); ctx.moveTo(wallX, y); ctx.lineTo(wallX + wallW, y); ctx.stroke(); }

  const fTopY = wallY + wallH;
  const fBotY = H - 26;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(wallX, fTopY);
  ctx.lineTo(wallX + wallW, fTopY);
  ctx.lineTo(wallX + wallW - 95, fBotY);
  ctx.lineTo(44, fBotY);
  ctx.closePath();
  const fg = ctx.createLinearGradient(0, fTopY, 0, fBotY);
  fg.addColorStop(0, '#EBF3F6');
  fg.addColorStop(1, '#F9FCFD');
  ctx.fillStyle = fg;
  ctx.fill();
  ctx.strokeStyle = '#C9DCE4';
  ctx.stroke();
  ctx.clip();

  ctx.strokeStyle = 'rgba(56,148,186,0.18)';
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    ctx.beginPath();
    ctx.moveTo(wallX + t * wallW, fTopY);
    ctx.lineTo(44 + t * (wallX + wallW - 139), fBotY);
    ctx.stroke();
  }
  for (let r = 1; r <= 9; r++) {
    const ty = fTopY + (r / 9) * (fBotY - fTopY);
    ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(W, ty); ctx.stroke();
  }
  ctx.restore();

  if (!doc.parts || doc.parts.length === 0) {
    drawEmptyBlueprintHint(ctx, W, H, false);
    return;
  }

  const drawExtrudedSprite = (spriteCanvas, x, y, w, h, thicknessPx, sideCol = '#8D735B') => {
    ctx.save();
    ctx.shadowColor = 'rgba(20,16,12,0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = thicknessPx * 1.4;
    ctx.shadowOffsetY = thicknessPx * 1.6;
    ctx.drawImage(spriteCanvas, x, y, w, h);
    ctx.restore();

    const sideC = document.createElement('canvas');
    sideC.width = spriteCanvas.width;
    sideC.height = spriteCanvas.height;
    const sctx = sideC.getContext('2d');
    sctx.drawImage(spriteCanvas, 0, 0);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = sideCol;
    sctx.fillRect(0, 0, sideC.width, sideC.height);

    const layersN = Math.max(3, Math.round(thicknessPx));
    for (let k = layersN; k >= 1; k--) {
      ctx.drawImage(sideC, x + k * 0.75, y + k * 0.95, w, h);
    }
    ctx.drawImage(spriteCanvas, x, y, w, h);
  };

  const layers = extractTopperBlueprintLayers(doc, papersMap);
  const bw = doc.boardW || 165;
  const bh = doc.boardH || 138;
  const sc = Math.min(2.0, 310 / Math.max(100, bw), 185 / Math.max(90, bh));

  const baseSil = buildDilatedSilhouetteCanvas(doc.parts, bw, bh, sc, (doc.baseOffsetMm || 5) + 2, '#C8A682', '#7E6146', 1.6, papersMap, imgCache);
  drawExtrudedSprite(baseSil.canvas, wallX + 205 - baseSil.cw / 2, 58, baseSil.cw, baseSil.ch, Math.max(4, depthPx * 0.65), '#7C5D42');

  const assembled = buildAssembledTopperCanvas(doc, papersMap, sc * 1.05, imgCache);
  drawExtrudedSprite(assembled.canvas, wallX + 185 - assembled.cw / 2, 248, assembled.cw, assembled.ch, Math.max(6, depthPx), '#3F342D');

  // 모든 분리 파츠 자동 균등 배치 (개수 제한 없음)
  const partLayers = layers.filter((l) => l.kind === 'single_part');
  if (partLayers.length > 0) {
    const spanW = 460;
    const slotW = Math.min(136, spanW / Math.max(1, partLayers.length));
    const startX = 165 + (spanW - slotW * partLayers.length) / 2;
    partLayers.forEach((pl, idx) => {
      const dp = pl.parts[0];
      const box = getPartBoxMm(dp);
      const maxDim = Math.min(118, slotW * 0.88);
      const ps = Math.min(maxDim / box.w, maxDim / box.h);
      const pc = document.createElement('canvas');
      pc.width = Math.ceil(box.w * ps + 20);
      pc.height = Math.ceil(box.h * ps + 20);
      const pctx = pc.getContext('2d');
      pctx.translate(10, 10);
      const normPart = normalizePartToOrigin(dp);
      drawTopperPartOnCtx(pctx, normPart, ps, papersMap, {
        strokeOnlyColor: dp.kind === 'image' ? '#FFFFFF' : '#1E1D1C',
        strokeExtraPx: 5.5,
        imgCache
      });
      drawTopperPartOnCtx(pctx, normPart, ps, papersMap, { shimmerAngle: 35, imgCache });

      const px = startX + idx * slotW;
      const py = 472 + (idx % 2) * 18;
      drawExtrudedSprite(pc, px, py, pc.width, pc.height, Math.max(5, depthPx * 0.75), '#4A3D34');
    });
  }

  if (doc.stickType !== 'none') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 6;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(386, 592, 11, 126, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 우측 레이어 전체 목록 자동 간격 배치
  const labelX = wallX + wallW - 152;
  const labelStep = Math.min(64, Math.max(28, 430 / Math.max(1, layers.length)));
  layers.forEach((ly, i) => {
    const yy = 78 + i * labelStep;
    if (yy > H - 40) return;
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 11px Pretendard, sans-serif';
    ctx.fillText(`${ly.code}: ${ly.title.split('(')[0].trim().slice(0, 14)}`, labelX, yy);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.moveTo(labelX - 16, yy + 4); ctx.lineTo(labelX + 138, yy + 4); ctx.stroke();
  });
}

// =====================================================================
// 8. [모드 D] 3D 사선 적층 단면도
// =====================================================================
export function renderTopperAngledStack3D(canvas, doc, papersMap = {}, opts = {}) {
  if (!canvas || !doc) return;
  const { stackLift = 10, imgCache = {} } = opts;
  const W = 940, H = 720;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');

  const bg = ctx.createRadialGradient(W * 0.48, H * 0.45, 60, W * 0.5, H * 0.5, W * 0.72);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(1, '#EEF2F6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (!doc.parts || doc.parts.length === 0) {
    drawEmptyBlueprintHint(ctx, W, H, false);
    return;
  }

  const layers = extractTopperBlueprintLayers(doc, papersMap);
  const tiltRad = (11 * Math.PI) / 180;
  const bw = doc.boardW || 165;
  const bh = doc.boardH || 138;
  const sc = Math.min(2.75, 430 / Math.max(100, bw), 330 / Math.max(90, bh));

  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(tiltRad);
  ctx.scale(1, 0.84);

  ctx.strokeStyle = 'rgba(56,148,186,0.25)';
  ctx.lineWidth = 1;
  for (let x = -380; x <= 380; x += 95) { ctx.beginPath(); ctx.moveTo(x, -300); ctx.lineTo(x, 300); ctx.stroke(); }
  for (let y = -280; y <= 280; y += 90) { ctx.beginPath(); ctx.moveTo(-420, y); ctx.lineTo(420, y); ctx.stroke(); }

  const drawStackedSlice = (spriteC, liftY, thickness, sideHex, shadowAlpha = 0.20) => {
    const sideC = document.createElement('canvas');
    sideC.width = spriteC.width;
    sideC.height = spriteC.height;
    const sctx = sideC.getContext('2d');
    sctx.drawImage(spriteC, 0, 0);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = sideHex;
    sctx.fillRect(0, 0, sideC.width, sideC.height);

    ctx.save();
    ctx.shadowColor = `rgba(15,23,42,${shadowAlpha})`;
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = -6;
    ctx.shadowOffsetY = 14;
    ctx.drawImage(sideC, -spriteC.width / 2, -spriteC.height / 2 - liftY + thickness);
    ctx.restore();

    for (let k = thickness; k >= 1; k--) {
      ctx.drawImage(sideC, -spriteC.width / 2, -spriteC.height / 2 - liftY + k);
    }
    ctx.drawImage(spriteC, -spriteC.width / 2, -spriteC.height / 2 - liftY);
  };

  if (doc.stickType !== 'none') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-6, (bh * sc) / 2 - 15, 12, 130, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const s1 = buildDilatedSilhouetteCanvas(doc.parts, bw, bh, sc, (doc.baseOffsetMm || 5) + 2.5, '#FFFFFF', '#CBD5E1', 1.4, papersMap, imgCache);
  drawStackedSlice(s1.canvas, 0, 9, '#9C8A78', 0.24);

  const s2 = buildDilatedSilhouetteCanvas(doc.parts, bw, bh, sc, (doc.baseOffsetMm || 5) + 0.4, '#FEF0C7', '#D97706', 1.0, papersMap, imgCache);
  drawStackedSlice(s2.canvas, stackLift * 0.8, 7, '#7C6855', 0.16);

  const s3 = buildAssembledTopperCanvas(doc, papersMap, sc, imgCache);
  drawStackedSlice(s3.canvas, stackLift * 1.7, 7, '#272422', 0.22);

  ctx.restore();

  const frontLayer = layers[layers.length - (doc.stickType !== 'none' ? 2 : 1)] || layers[2];
  drawCadCallout(ctx, W * 0.19, H * 0.42, 168, H * 0.36, layers[0]?.code || 'Layer 1', layers[0]?.subLabel || '350g 베이스', false, false);
  drawCadCallout(ctx, W * 0.72, H * 0.22, 745, H * 0.16, frontLayer ? `${frontLayer.code}: Front` : 'Front Layer', frontLayer?.title || '전면 포인트 · 파츠', true, false);
  drawCadCallout(ctx, W * 0.75, H * 0.43, 745, H * 0.39, layers[1]?.code || 'Layer 2', `폼테이프 ${doc.foamMm || 1.5}mm 입체 적층`, true, false);
  drawCadCallout(ctx, W * 0.73, H * 0.62, 745, H * 0.60, `총 ${layers.length}층 적층`, `${bw}×${bh}mm · 실루엣 1:1 커팅`, true, false);
}

// =====================================================================
// 9. 개별 레이어 단독 1:1 실측 SVG / 다층 R12 DXF 출력기
//    - Base / Outline / TextBg: 진짜 단일 웰드 외곽 폴리곤(Marching Squares) 출력!
//    - Image 파츠: Print & Cut 이미지 + 실루엣 빨간 커팅선 출력!
// =====================================================================
export function buildSingleLayerCutSvg(doc, layer, papersMap = {}, watermarkXml = '', imgCache = {}) {
  const bw = doc.boardW || 165;
  const bh = doc.boardH || 138;
  const pad = 10;
  const w = bw + pad * 2;
  const h = bh + pad * 2;

  let body = '';
  if (layer.kind === 'stick') {
    const len = doc.stickLenMm || 150;
    body = `<rect x="${(w / 2 - 2).toFixed(2)}" y="${pad}" width="4" height="${len}" rx="2" fill="none" stroke="#FF0000" stroke-width="0.15" />`;
  } else if (['base_weld', 'outline_weld', 'text_bg'].includes(layer.kind) && typeof document !== 'undefined') {
    // 진짜 통합 웰드 외곽선 폴리곤 추출 -> 실루엣 스튜디오에서 별도 용접 없이 즉시 컷팅 가능!
    const traceScale = 2.6;
    const sil = buildDilatedSilhouetteCanvas(layer.parts || [], bw, bh, traceScale, layer.offsetMm || 3, '#000000', null, 0, papersMap, imgCache);
    const loops = traceCanvasAlphaContoursMm(sil.canvas, sil.marginPx, traceScale);
    loops.forEach((lp, idx) => {
      const pts = lp.map((pt) => `${(pt.x + pad).toFixed(2)},${(pt.y + pad).toFixed(2)}`).join(' ');
      body += `<polygon id="WELD_${layer.index}_${idx}" points="${pts}" fill="none" stroke="#FF0000" stroke-width="0.15" />\n    `;
    });
  } else {
    (layer.parts || []).forEach((p, idx) => {
      if (p.kind === 'text') {
        const fs = Number(p.fontSize) || 18;
        const rot = p.rot ? ` transform="rotate(${p.rot} ${((p.x || 0) + pad).toFixed(2)} ${((p.y || 0) + pad).toFixed(2)})"` : '';
        body += `<text id="L_${layer.index}_T_${idx}" x="${((p.x || 0) + pad).toFixed(2)}" y="${((p.y || 0) + pad).toFixed(2)}" text-anchor="middle" font-family="Pretendard, sans-serif" font-weight="900" font-size="${fs}" fill="${layer.kind === 'text_chars' ? (p.color || '#111') : 'none'}" stroke="#FF0000" stroke-width="0.15" stroke-linejoin="round"${rot}>${p.text || ''}</text>\n    `;
      } else if (p.kind === 'shape' && p.path) {
        const sx = (p.w || 36) / 60;
        const sy = (p.h || 36) / 60;
        const rot = p.rot ? ` rotate(${p.rot} ${((p.w || 36) / 2).toFixed(2)} ${((p.h || 36) / 2).toFixed(2)})` : '';
        body += `<g transform="translate(${((p.x || 0) + pad).toFixed(2)} ${((p.y || 0) + pad).toFixed(2)})${rot} scale(${sx.toFixed(4)} ${sy.toFixed(4)})"><path d="${p.path}" fill="none" stroke="#FF0000" stroke-width="${(0.15 / Math.max(0.2, Math.min(sx, sy))).toFixed(3)}" /></g>\n    `;
      } else if (p.kind === 'poly' && p.nodes?.length >= 3) {
        const pts = p.nodes.map((pt) => `${(pt.x + pad).toFixed(2)},${(pt.y + pad).toFixed(2)}`).join(' ');
        body += `<polygon points="${pts}" fill="none" stroke="#FF0000" stroke-width="0.15" />\n    `;
      } else if (p.kind === 'image') {
        const px = (p.x || 0) + pad;
        const py = (p.y || 0) + pad;
        const pw = p.w || 48;
        const ph = p.h || 48;
        if (p.imageUrl) {
          body += `<image href="${p.imageUrl}" x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${pw.toFixed(2)}" height="${ph.toFixed(2)}" preserveAspectRatio="xMidYMid meet" />\n    `;
        }
        // 이미지 파츠의 실제 알파 실루엣(+2mm Print & Cut 여백) 외곽선 추출
        if (typeof document !== 'undefined' && p.imageUrl && imgCache[p.imageUrl]) {
          const ts = 2.6;
          const sil = buildDilatedSilhouetteCanvas([p], bw, bh, ts, layer.offsetMm || 2.0, '#000000', null, 0, papersMap, imgCache);
          const loops = traceCanvasAlphaContoursMm(sil.canvas, sil.marginPx, ts);
          loops.forEach((lp, li) => {
            const pts = lp.map((pt) => `${(pt.x + pad).toFixed(2)},${(pt.y + pad).toFixed(2)}`).join(' ');
            body += `<polygon id="IMG_CUT_${idx}_${li}" points="${pts}" fill="none" stroke="#FF0000" stroke-width="0.15" />\n    `;
          });
        } else {
          body += `<rect x="${(px - 2).toFixed(2)}" y="${(py - 2).toFixed(2)}" width="${(pw + 4).toFixed(2)}" height="${(ph + 4).toFixed(2)}" rx="4" fill="none" stroke="#FF0000" stroke-width="0.15" />\n    `;
        }
      }
    });
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">
  <g id="${layer.id.toUpperCase()}">
    ${body}
  </g>${watermarkXml}
</svg>`;
}

export function buildAllLayersSeparatedDxf(doc, papersMap = {}, imgCache = {}) {
  const layers = extractTopperBlueprintLayers(doc, papersMap);
  const bw = doc.boardW || 165;
  const bh = doc.boardH || 138;
  const polylines = [];

  layers.forEach((ly) => {
    const layerTag = `LAYER_${ly.index}_${ly.kind.toUpperCase()}`;
    if (ly.kind === 'stick') {
      const cx = bw / 2;
      const len = doc.stickLenMm || 150;
      polylines.push({
        layer: layerTag,
        closed: true,
        points: [{ x: cx - 2, y: 0 }, { x: cx + 2, y: 0 }, { x: cx + 2, y: len }, { x: cx - 2, y: len }]
      });
      return;
    }

    if (['base_weld', 'outline_weld', 'text_bg'].includes(ly.kind) && typeof document !== 'undefined') {
      const ts = 2.4;
      const sil = buildDilatedSilhouetteCanvas(ly.parts || [], bw, bh, ts, ly.offsetMm || 3, '#000000', null, 0, papersMap, imgCache);
      const loops = traceCanvasAlphaContoursMm(sil.canvas, sil.marginPx, ts);
      loops.forEach((lp) => polylines.push({ layer: layerTag, closed: true, points: lp }));
      return;
    }

    (ly.parts || []).forEach((p) => {
      if (p.kind === 'poly' && p.nodes?.length >= 3) {
        polylines.push({ layer: layerTag, closed: true, points: p.nodes });
      } else if (typeof document !== 'undefined' && (p.kind === 'shape' || p.kind === 'image')) {
        const ts = 2.4;
        const sil = buildDilatedSilhouetteCanvas([p], bw, bh, ts, ly.offsetMm || 0.4, '#000000', null, 0, papersMap, imgCache);
        const loops = traceCanvasAlphaContoursMm(sil.canvas, sil.marginPx, ts);
        if (loops.length > 0) {
          loops.forEach((lp) => polylines.push({ layer: layerTag, closed: true, points: lp }));
          return;
        }
      } else {
        const pad = ly.offsetMm || 0;
        const w = p.kind === 'text' ? Math.max(24, (p.text || '').length * (p.fontSize || 18) * 0.72) : (p.w || 36);
        const h = p.kind === 'text' ? (p.fontSize || 18) * 1.15 : (p.h || 36);
        const x = (p.kind === 'text' ? (p.x || 0) - w / 2 : (p.x || 0)) - pad;
        const y = (p.kind === 'text' ? (p.y || 0) - h * 0.75 : (p.y || 0)) - pad;
        polylines.push({
          layer: layerTag,
          closed: true,
          points: [
            { x, y }, { x: x + w + pad * 2, y },
            { x: x + w + pad * 2, y: y + h + pad * 2 }, { x, y: y + h + pad * 2 }
          ]
        });
      }
    });
  });

  return buildTrueSilhouetteDxfR12(polylines, bh);
}
