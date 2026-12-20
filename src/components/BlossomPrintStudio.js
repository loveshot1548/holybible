// src/components/BlossomPrintStudio.js
// 블라썸토퍼 아틀리에 Pro v4.0 — A4/A5/A3 1:1 실측 도안 + 조립설명서 한 장 인쇄 PDF · 다면 배열 · 재료 치수 & 원가 계산 엔진

export const LINE_ROLE_META = {
  cut: { id: 'cut', label: '커팅선', short: 'CUT', stroke: '#C84B31', dash: '', desc: '실루엣/칼 컷팅 외곽선' },
  print: { id: 'print', label: '인쇄선', short: 'PRINT', stroke: '#1C1917', dash: '', desc: '프린터 출력용 도안·글자선' },
  score: { id: 'score', label: '접는선', short: 'SCORE', stroke: '#7C5A3C', dash: '2.5 1.8', desc: '입체 페이퍼크래프트 접기/오시선' },
  guide: { id: 'guide', label: '배경선', short: 'GUIDE', stroke: '#4E8296', dash: '1.2 1.6', desc: '배치 기준·참고선 (커팅 제외)' }
};

export function computeElementMetrics(el, workflow = 'glass', craftMeta = {}) {
  if (!el) return { w: 0, h: 0, areaCm2: 0, perimeterMm: 0, postW: 0, postH: 0 };
  let w = 0;
  let h = 0;
  let perimeterMm = 0;
  let areaMm2 = 0;

  if (el.type === 'line') {
    const dx = (el.x2 || 0) - (el.x1 || 0);
    const dy = (el.y2 || 0) - (el.y1 || 0);
    const len = Math.hypot(dx, dy);
    w = Math.abs(dx);
    h = Math.abs(dy);
    perimeterMm = len;
  } else if (el.type === 'curve') {
    const d1 = Math.hypot((el.cx || 0) - (el.x1 || 0), (el.cy || 0) - (el.y1 || 0));
    const d2 = Math.hypot((el.x2 || 0) - (el.cx || 0), (el.y2 || 0) - (el.cy || 0));
    const chord = Math.hypot((el.x2 || 0) - (el.x1 || 0), (el.y2 || 0) - (el.y1 || 0));
    perimeterMm = (chord + d1 + d2) * 0.5;
    w = Math.max(el.x1, el.x2, el.cx) - Math.min(el.x1, el.x2, el.cx);
    h = Math.max(el.y1, el.y2, el.cy) - Math.min(el.y1, el.y2, el.cy);
  } else if (el.type === 'path' || el.type === 'freehand') {
    const pts = el.type === 'path' ? (el.nodes || []) : (el.points || []);
    if (pts.length >= 2) {
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      w = Math.max(...xs) - Math.min(...xs);
      h = Math.max(...ys) - Math.min(...ys);
      for (let i = 1; i < pts.length; i++) {
        perimeterMm += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      }
      if (el.closed) {
        perimeterMm += Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y);
        areaMm2 = w * h * 0.72;
      }
    }
  } else {
    w = Number(el.w) || 0;
    h = Number(el.h) || 0;
    if (el.shapeId === 'circle' || el.shapeId === 'ellipse' || el.shapeId === 'punch_hole') {
      const a = w / 2;
      const b = h / 2;
      areaMm2 = Math.PI * a * b;
      perimeterMm = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    } else if (el.shapeId === 'arch' || el.shapeId === 'frame_arch') {
      const r = w / 2;
      const rectH = Math.max(0, h - r);
      areaMm2 = w * rectH + (Math.PI * r * r) / 2;
      perimeterMm = w + 2 * rectH + Math.PI * r;
    } else {
      areaMm2 = w * h * 0.85;
      perimeterMm = 2 * (w + h);
    }
  }

  const shrinkRatio = workflow === 'shrinkles' ? Math.max(0.3, Math.min(0.65, (Number(craftMeta.shrinkPct) || 42) / 100)) : 1;
  return {
    w: Number(w.toFixed(1)),
    h: Number(h.toFixed(1)),
    areaCm2: Number((areaMm2 / 100).toFixed(1)),
    perimeterMm: Number(perimeterMm.toFixed(1)),
    postW: Number((w * shrinkRatio).toFixed(1)),
    postH: Number((h * shrinkRatio).toFixed(1))
  };
}

// 프로젝트 전체 재료 치수 & 원데이 클래스 원가 자동 집계
export function computeProjectMaterialSummary(project, workflow = 'glass') {
  const steps = project?.steps || [];
  const cm = project?.craftMeta || {};
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let totalLeadlineMm = 0;
  let totalAreaCm2 = 0;
  let partCount = 0;
  const materialGroups = {};
  const punchWarnings = [];

  steps.forEach((st, sIdx) => {
    (st.elements || []).forEach((el) => {
      if (el.hidden || el.lineRole === 'guide') return;
      partCount += 1;
      const m = computeElementMetrics(el, workflow, cm);
      totalAreaCm2 += m.areaCm2;

      if (el.type === 'line') {
        minX = Math.min(minX, el.x1, el.x2); maxX = Math.max(maxX, el.x1, el.x2);
        minY = Math.min(minY, el.y1, el.y2); maxY = Math.max(maxY, el.y1, el.y2);
      } else if (el.type === 'curve') {
        minX = Math.min(minX, el.x1, el.x2, el.cx); maxX = Math.max(maxX, el.x1, el.x2, el.cx);
        minY = Math.min(minY, el.y1, el.y2, el.cy); maxY = Math.max(maxY, el.y1, el.y2, el.cy);
      } else if (el.type === 'path' || el.type === 'freehand') {
        const pts = el.type === 'path' ? (el.nodes || []) : (el.points || []);
        pts.forEach((p) => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });
      } else {
        minX = Math.min(minX, el.x || 0); maxX = Math.max(maxX, (el.x || 0) + (el.w || 0));
        minY = Math.min(minY, el.y || 0); maxY = Math.max(maxY, (el.y || 0) + (el.h || 0));
      }

      if (el.material === 'leadline' || (workflow === 'glass' && el.stroke && el.stroke !== 'none')) {
        totalLeadlineMm += m.perimeterMm;
      }

      if (workflow === 'shrinkles' && el.shapeId === 'punch_hole') {
        const postDia = m.postW;
        if (postDia < 2.0) {
          punchWarnings.push(`${el.name || '타공'} 구운 후 ${postDia}mm (O링 통과 권장 2.2mm 이상)`);
        }
      }

      const matKey = el.partSpec || el.fillMaterial || el.material || '기본 소재';
      if (!materialGroups[matKey]) {
        materialGroups[matKey] = {
          spec: matKey,
          count: 0,
          maxW: 0,
          maxH: 0,
          areaCm2: 0,
          perimeterMm: 0,
          stepLabel: `L${String(sIdx + 1).padStart(2, '0')}`
        };
      }
      const g = materialGroups[matKey];
      g.count += 1;
      g.maxW = Math.max(g.maxW, m.w);
      g.maxH = Math.max(g.maxH, m.h);
      g.areaCm2 = Number((g.areaCm2 + m.areaCm2).toFixed(1));
      g.perimeterMm = Number((g.perimeterMm + m.perimeterMm).toFixed(1));
    });
  });

  const artW = Number.isFinite(minX) ? Number(Math.max(0, maxX - minX).toFixed(1)) : 0;
  const artH = Number.isFinite(minY) ? Number(Math.max(0, maxY - minY).toFixed(1)) : 0;
  const shrinkRatio = workflow === 'shrinkles' ? Math.max(0.3, Math.min(0.65, (Number(cm.shrinkPct) || 42) / 100)) : 1;

  // 현실적인 공방 1인분 재료 원가 추정 (KRW)
  const leadlineWithMarginCm = Number(((totalLeadlineMm * 1.15) / 10).toFixed(1));
  let estimatedMaterialCost = 0;
  if (workflow === 'glass') {
    estimatedMaterialCost = Math.round(2800 + leadlineWithMarginCm * 22 + totalAreaCm2 * 18);
  } else if (workflow === 'topper') {
    estimatedMaterialCost = Math.round(900 + steps.length * 650 + totalAreaCm2 * 6);
  } else if (workflow === 'shrinkles') {
    estimatedMaterialCost = Math.round(1400 + totalAreaCm2 * 14 + (cm.uvResin ? 1200 : 0));
  } else {
    const wt = Math.max(50, Number(cm.totalWeightG) || 210);
    estimatedMaterialCost = Math.round(1500 + wt * 22);
  }

  return {
    artW,
    artH,
    artPostW: Number((artW * shrinkRatio).toFixed(1)),
    artPostH: Number((artH * shrinkRatio).toFixed(1)),
    partCount,
    totalAreaCm2: Number(totalAreaCm2.toFixed(1)),
    leadlineCm: leadlineWithMarginCm,
    materialGroups: Object.values(materialGroups),
    punchWarnings,
    estimatedMaterialCost,
    suggestedClassPrice: Math.ceil((estimatedMaterialCost * 4.5 + 15000) / 5000) * 5000,
    suggestedSalePrice: Math.ceil((estimatedMaterialCost * 3.2 + 4000) / 1000) * 1000
  };
}

// =====================================================================
// A4 1:1 실측 도안 + 조립설명서 한 장 인쇄 / PDF 팝업 생성기 (100% 실제 mm 치수 출력)
// =====================================================================
export function openA4BlueprintPrintSheet({
  project,
  workflow = 'glass',
  categoryLabel = '글라스아트',
  svgMarkup = '',
  logoDataUrl = '',
  printMode = 'combined', // 'combined' | 'blueprint_only' | 'manual_only'
  orientation = 'portrait', // 'portrait' | 'landscape'
  copiesPerSheet = 1, // 1 | 4 | 6 | 8 (blueprint_only 다면 배열)
  includePartNumbers = true,
  includeCalibrationRuler = true,
  brandName = 'BLOSSOM TOPPER',
  brandHandle = '@blossom_topper_'
}) {
  if (!project) return false;
  const summary = computeProjectMaterialSummary(project, workflow);
  const bw = project.boardW || 200;
  const bh = project.boardH || 150;
  const steps = project.steps || [];
  const pageW = orientation === 'landscape' ? 297 : 210;
  const pageH = orientation === 'landscape' ? 210 : 297;

  // combined 모드에서는 A4 상단 영역에 1:1 실측 그대로 넣되, A4 인쇄 폭(186mm)을 넘으면 안내 배지 표시
  const maxPrintW = pageW - 22;
  const maxPrintH = printMode === 'combined' ? (orientation === 'landscape' ? 140 : 142) : (pageH - 38);
  const fitScale = Math.min(1, maxPrintW / bw, maxPrintH / bh);
  const renderW = Number((bw * fitScale).toFixed(1));
  const renderH = Number((bh * fitScale).toFixed(1));
  const scalePct = Math.round(fitScale * 100);

  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const bomRowsHtml = [];
  steps.forEach((st, sIdx) => {
    (st.elements || []).forEach((el) => {
      if (el.hidden || el.lineRole === 'guide') return;
      if (!el.partNo && el.type === 'line') return;
      const m = computeElementMetrics(el, workflow, project.craftMeta);
      const col = el.type === 'text' ? el.color : (el.fill && el.fill !== 'none' ? el.fill : el.stroke || '#22201E');
      const roleInfo = LINE_ROLE_META[el.lineRole || 'print'] || LINE_ROLE_META.print;
      const sizeStr = workflow === 'shrinkles'
        ? `${m.w}×${m.h}mm (구운후 ${m.postW}×${m.postH}mm)`
        : `${m.w}×${m.h}mm`;
      bomRowsHtml.push(`
        <tr>
          <td class="mono center bold">${esc(el.partNo || '-')}</td>
          <td><span class="swatch" style="background:${esc(col)}"></span>${esc(el.name || el.shapeId || el.type)}</td>
          <td>${esc(el.partSpec || el.material || '-')}</td>
          <td class="mono">${sizeStr}</td>
          <td class="mono center">${roleInfo.label}</td>
          <td class="mono center">L${String(sIdx + 1).padStart(2, '0')}</td>
        </tr>
      `);
    });
  });

  const stepsHtml = steps
    .map(
      (st, idx) => `
      <div class="step-card">
        <div class="step-head">
          <span class="step-num">STEP ${String(idx + 1).padStart(2, '0')}</span>
          <span class="step-title">${esc(st.title?.replace(/^\d+\s*·?\s*/, '') || '')}</span>
          <span class="step-meta">${esc(st.duration || '')} · ${st.thicknessMm || 2}mm</span>
        </div>
        ${st.materials ? `<div class="step-mat">준비 재료: ${esc(st.materials)}</div>` : ''}
        ${st.description ? `<p class="step-desc">${esc(st.description)}</p>` : ''}
        ${st.connectionNote ? `<p class="step-conn">결합 포인트: ${esc(st.connectionNote)}</p>` : ''}
      </div>
    `
    )
    .join('');

  // 다면 배열(Nesting) HTML 생성
  let nestingGridHtml = '';
  if (printMode === 'blueprint_only' && copiesPerSheet > 1) {
    const cols = copiesPerSheet === 4 ? 2 : copiesPerSheet === 6 ? 2 : 2;
    const rows = Math.ceil(copiesPerSheet / cols);
    const cellW = Math.floor((pageW - 24 - (cols - 1) * 4) / cols);
    const cellH = Math.floor((pageH - 42 - (rows - 1) * 4) / rows);
    const cellScale = Math.min(1, cellW / bw, cellH / bh);
    const cw = Number((bw * cellScale).toFixed(1));
    const ch = Number((bh * cellScale).toFixed(1));
    const items = Array.from({ length: copiesPerSheet }, () => `
      <div class="nest-cell" style="width:${cw}mm;height:${ch}mm;">
        ${svgMarkup.replace(/width="[^"]*"/, `width="${cw}mm"`).replace(/height="[^"]*"/, `height="${ch}mm"`)}
      </div>
    `).join('');
    nestingGridHtml = `<div class="nest-grid" style="grid-template-columns:repeat(${cols}, ${cw}mm);">${items}</div>`;
  }

  const scaledSvg = svgMarkup
    .replace(/width="[^"]*"/, `width="${renderW}mm"`)
    .replace(/height="[^"]*"/, `height="${renderH}mm"`);

  const calibrationHtml = includeCalibrationRuler
    ? `
      <div class="calib">
        <div class="calib-bar"><span>0</span><span>10</span><span>20</span><span>30</span><span>40</span><span>50mm</span></div>
        <span class="calib-note">프린터 실측 교정자 (자로 재었을 때 정확히 50mm이면 100% 실제 크기 출력)</span>
      </div>
    `
    : '';

  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>${esc(project.title)} - ${esc(brandName)} A4 실측 도안</title>
  <style>
    @page { size: A4 ${orientation}; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; background: #EAE6DF; font-family: 'Pretendard', -apple-system, 'Malgun Gothic', sans-serif; color: #1C1917; }
    .toolbar { position: sticky; top: 0; z-index: 50; background: #1C1917; color: #F5F3EF; padding: 10px 18px; display: flex; align-items: center; justify-content: space-between; font-size: 12px; }
    .toolbar button { background: #C8A97E; color: #141311; border: 0; padding: 7px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; }
    .sheet { width: ${pageW}mm; min-height: ${pageH}mm; margin: 14px auto; background: #FFFFFF; padding: 10mm 11mm; box-shadow: 0 12px 36px rgba(0,0,0,0.16); display: flex; flex-direction: column; justify-content: space-between; gap: 4mm; }
    .sheet-head { display: flex; align-items: flex-end; justify-content: space-between; border-bottom: 0.45mm solid #1C1917; padding-bottom: 2.5mm; }
    .brand { display: flex; align-items: center; gap: 3mm; }
    .brand img { height: 7.5mm; object-fit: contain; }
    .brand-txt { font-size: 10pt; font-weight: 800; letter-spacing: 0.14em; }
    .doc-title { font-size: 13pt; font-weight: 800; margin: 0; }
    .doc-sub { font-size: 7.5pt; color: #57534E; margin-top: 1mm; font-family: ui-monospace, monospace; }
    .blueprint-box { display: flex; flex-direction: column; align-items: center; justify-content: center; border: 0.25mm solid #D6D3CD; padding: 3mm; background: #FFFFFF; }
    .blueprint-caption { width: 100%; display: flex; justify-content: space-between; font-size: 7pt; color: #57534E; font-family: ui-monospace, monospace; margin-bottom: 2mm; }
    .nest-grid { display: grid; gap: 4mm; justify-content: center; margin: auto; }
    .nest-cell { border: 0.2mm dashed #A8A29E; display: flex; align-items: center; justify-content: center; }
    .two-col { display: grid; grid-template-columns: 1.08fr 0.92fr; gap: 4.5mm; align-items: start; }
    .sec-title { font-size: 8pt; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; border-bottom: 0.3mm solid #D6D3CD; padding-bottom: 1.2mm; margin-bottom: 2mm; color: #1C1917; }
    table { width: 100%; border-collapse: collapse; font-size: 7.2pt; }
    th { background: #F5F3EF; text-align: left; padding: 1.4mm 1.6mm; border-bottom: 0.35mm solid #1C1917; font-weight: 700; }
    td { padding: 1.3mm 1.6mm; border-bottom: 0.2mm solid #E7E5E4; vertical-align: middle; }
    .mono { font-family: ui-monospace, monospace; }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .swatch { display: inline-block; width: 2.8mm; height: 2.8mm; border-radius: 50%; border: 0.2mm solid rgba(0,0,0,0.25); margin-right: 1.5mm; vertical-align: middle; }
    .step-card { border-left: 0.6mm solid #9A7B56; padding-left: 2.5mm; margin-bottom: 2.4mm; }
    .step-head { display: flex; align-items: baseline; justify-content: space-between; gap: 2mm; }
    .step-num { font-family: ui-monospace, monospace; font-size: 7pt; font-weight: 800; color: #9A7B56; }
    .step-title { font-size: 8pt; font-weight: 700; flex: 1; }
    .step-meta { font-family: ui-monospace, monospace; font-size: 6.8pt; color: #78716C; }
    .step-mat { font-size: 6.8pt; color: #57534E; margin-top: 0.6mm; }
    .step-desc { font-size: 7.2pt; line-height: 1.48; margin: 0.8mm 0 0; }
    .step-conn { font-size: 6.8pt; color: #57534E; margin: 0.6mm 0 0; }
    .sheet-foot { display: flex; align-items: center; justify-content: space-between; border-top: 0.25mm solid #D6D3CD; padding-top: 2mm; font-size: 6.8pt; color: #78716C; }
    .calib { display: flex; align-items: center; gap: 3mm; }
    .calib-bar { width: 50mm; height: 3.8mm; border-bottom: 0.35mm solid #1C1917; border-left: 0.35mm solid #1C1917; border-right: 0.35mm solid #1C1917; display: flex; justify-content: space-between; align-items: flex-end; padding: 0 0.5mm 0.4mm; font-family: ui-monospace, monospace; font-size: 5.8pt; }
    .calib-note { font-size: 6.5pt; color: #57534E; }
    @media print {
      body { background: #FFFFFF; }
      .toolbar { display: none !important; }
      .sheet { margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span><strong>${esc(project.title)}</strong> · A4 실측 도안 인쇄 미리보기 (인쇄 설정에서 배율 <strong>100% / 실제 크기</strong> 및 여백 <strong>없음</strong> 선택)</span>
    <div style="display:flex;gap:8px;">
      <button onclick="window.print()">인쇄 / PDF로 저장</button>
    </div>
  </div>
  <div class="sheet">
    <div class="sheet-head">
      <div>
        <h1 class="doc-title">${esc(project.title)}</h1>
        <div class="doc-sub">
          CATEGORY: ${esc(categoryLabel)} · ARTWORK: ${summary.artW}×${summary.artH}mm
          ${workflow === 'shrinkles' ? `→ POST-BAKE: ${summary.artPostW}×${summary.artPostH}mm (${project.craftMeta?.shrinkPct || 42}%)` : ''}
          ${workflow === 'glass' ? ` · LEADLINE: 약 ${summary.leadlineCm}cm` : ''}
          · SCALE: ${scalePct}% (${renderW}×${renderH}mm)
        </div>
      </div>
      <div class="brand">
        ${logoDataUrl ? `<img src="${logoDataUrl}" alt="${esc(brandName)}" />` : `<span class="brand-txt">${esc(brandName)}</span>`}
      </div>
    </div>

    ${
      printMode !== 'manual_only'
        ? `
        <div class="blueprint-box">
          <div class="blueprint-caption">
            <span>1:1 실측 도안 (${bw}×${bh}mm 원판 · 출력 배율 ${scalePct}%)${includePartNumbers ? ' · 파트 번호 표기' : ''}</span>
            <span>실선: 인쇄/커팅 · 파선: 접는선 · 점선: 배경참고선</span>
          </div>
          ${copiesPerSheet > 1 && printMode === 'blueprint_only' ? nestingGridHtml : scaledSvg}
        </div>
      `
        : ''
    }

    ${
      printMode !== 'blueprint_only'
        ? `
        <div class="two-col">
          <div>
            <div class="sec-title">ASSEMBLY GUIDE · 단계별 제작 및 조립 순서</div>
            ${stepsHtml}
          </div>
          <div>
            <div class="sec-title">PARTS & DIMENSIONS · 파트 번호 및 재료 치수표</div>
            <table>
              <thead>
                <tr>
                  <th class="center">No.</th>
                  <th>파트명</th>
                  <th>소재/종이/시트</th>
                  <th>실측 치수</th>
                  <th class="center">선종류</th>
                  <th class="center">층</th>
                </tr>
              </thead>
              <tbody>
                ${bomRowsHtml.join('') || '<tr><td colspan="6" class="center">등록된 파트가 없습니다.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `
        : ''
    }

    <div class="sheet-foot">
      ${calibrationHtml}
      <div class="mono">${esc(brandName)} · ${esc(brandHandle)} · ${new Date().toISOString().slice(0, 10)}</div>
    </div>
  </div>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=980,height=1020');
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}
