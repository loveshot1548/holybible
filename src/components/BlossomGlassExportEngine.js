// src/components/BlossomGlassExportEngine.js
// Blossom Atelier — 실루엣 스튜디오(SVG·DXF·색상별 자동 네스팅 매트) · 아크릴 레이저 발주 · A4 1:1 3P 올인원 출력 엔진
import { GLASS_DEFAULT_FILMS, GLASS_LEADLINE_COLORS } from './BlossomCraftSpecs';
import {
  buildSilhouetteRegMarksSvg,
  buildTrueSilhouetteDxfR12,
  drawSilhouetteRegMarksCanvas
} from './BlossomPrecisionVectorKernel';
import {
  mirrorPoly,
  offsetGlassPolygon,
  polyBounds,
  polyCentroid,
  transformPoly
} from './BlossomGlassVectorEngine';

export function computeColorSeparatedFilmSheets(doc, filmsMap, opts = {}) {
  const {
    matW = 300,
    matH = 300,
    filmOverlapMm = 1.5,
    mirrorForBackside = true,
    gapMm = 5,
    marginMm = 12
  } = opts;

  const groups = new Map();
  (doc.cells || []).forEach((cell, idx) => {
    if (cell.hidden || cell.isMirror || !cell.points || cell.points.length < 3) return;
    const fid = cell.filmId || GLASS_DEFAULT_FILMS[0].id;
    const film = filmsMap[fid] || GLASS_DEFAULT_FILMS[0];
    if (!groups.has(fid)) groups.set(fid, { film, rawCells: [] });
    groups.get(fid).rawCells.push({ cell, num: cell.num || idx + 1 });
  });

  const sheets = [];
  groups.forEach(({ film, rawCells }) => {
    const pieces = rawCells.map(({ cell, num }) => {
      const oriented = mirrorForBackside
        ? mirrorPoly(cell.points, 'x', doc.boardW || 210, doc.boardH || 297)
        : cell.points;
      const expanded = filmOverlapMm > 0.05 ? (offsetGlassPolygon(oriented, filmOverlapMm) || oriented) : oriented;
      const bb = polyBounds(expanded);
      const localPts = transformPoly(expanded, { dx: -bb.minX, dy: -bb.minY });
      return {
        num,
        name: cell.name,
        w: Number(bb.w.toFixed(1)),
        h: Number(bb.h.toFixed(1)),
        localPts
      };
    });

    pieces.sort((a, b) => b.h - a.h);
    let curX = marginMm;
    let curY = marginMm;
    let rowH = 0;
    const placed = [];

    pieces.forEach((pc) => {
      if (curX + pc.w > matW - marginMm && curX > marginMm) {
        curX = marginMm;
        curY += rowH + gapMm;
        rowH = 0;
      }
      const placedPts = transformPoly(pc.localPts, { dx: curX, dy: curY });
      placed.push({
        ...pc,
        x: Number(curX.toFixed(1)),
        y: Number(curY.toFixed(1)),
        points: placedPts
      });
      curX += pc.w + gapMm;
      if (pc.h > rowH) rowH = pc.h;
    });

    const usedH = Number(Math.min(matH, curY + rowH + marginMm).toFixed(1));
    sheets.push({
      film,
      matW,
      matH,
      usedH,
      mirrorForBackside,
      filmOverlapMm,
      pieces: placed
    });
  });

  return sheets;
}

export function renderSilhouetteFilmCutMatCanvas(canvas, sheet, opts = {}) {
  if (!canvas || !sheet) return;
  const { isDark = false, showRegMarks = true } = opts;
  const W = 760;
  const H = 760;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.fillStyle = isDark ? '#11151B' : '#F3F4F6';
  ctx.fillRect(0, 0, W, H);

  const pad = 44;
  const scale = (W - pad * 2) / sheet.matW;
  const offX = pad;
  const offY = pad;

  ctx.fillStyle = isDark ? '#1A2029' : '#FFFFFF';
  ctx.fillRect(offX, offY, sheet.matW * scale, sheet.matH * scale);

  for (let m = 0; m <= sheet.matW; m += 10) {
    const px = offX + m * scale;
    const py = offY + m * scale;
    const isMajor = m % 50 === 0;
    ctx.strokeStyle = isMajor
      ? (isDark ? 'rgba(148,163,184,0.28)' : 'rgba(15,118,110,0.22)')
      : (isDark ? 'rgba(148,163,184,0.09)' : 'rgba(15,118,110,0.08)');
    ctx.lineWidth = isMajor ? 1.1 : 0.7;
    ctx.beginPath();
    ctx.moveTo(px, offY); ctx.lineTo(px, offY + sheet.matH * scale);
    ctx.moveTo(offX, py); ctx.lineTo(offX + sheet.matW * scale, py);
    ctx.stroke();
  }

  ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
  ctx.font = '700 10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (let m = 0; m <= sheet.matW; m += 50) ctx.fillText(`${m}`, offX + m * scale, offY - 10);
  ctx.textAlign = 'right';
  for (let m = 0; m <= sheet.matH; m += 50) ctx.fillText(`${m}`, offX - 8, offY + m * scale + 3);
  ctx.textAlign = 'left';

  if (showRegMarks) {
    drawSilhouetteRegMarksCanvas(ctx, offX, offY, sheet.matW, sheet.matH, scale, 10);
  }

  ctx.strokeStyle = '#0F766E';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([5, 3]);
  ctx.strokeRect(offX, offY, sheet.matW * scale, sheet.usedH * scale);
  ctx.setLineDash([]);

  sheet.pieces.forEach((pc) => {
    ctx.save();
    ctx.beginPath();
    pc.points.forEach((p, i) => {
      const px = offX + p.x * scale;
      const py = offY + p.y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = sheet.film.color;
    ctx.globalAlpha = 0.74;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const c = polyCentroid(pc.points);
    const cx = offX + c.x * scale;
    const cy = offY + c.y * scale;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${pc.num}`, cx, cy + 0.5);
    ctx.restore();
  });

  ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
  ctx.font = '800 12px Pretendard, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    `SILHOUETTE MAT 300×300mm · ${sheet.film.name} (${sheet.pieces.length}조각 · 필요 높이 ${sheet.usedH}mm) · +${sheet.filmOverlapMm}mm 여유 ${sheet.mirrorForBackside ? '· 뒷면 반전됨' : ''}`,
    offX,
    H - 14
  );
  ctx.restore();
}

export function buildSingleFilmSheetSvg(sheet, opts = {}) {
  const { showRegMarks = true } = opts;
  const toPts = (pts) => pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  const paths = sheet.pieces
    .map((pc) => `    <polygon id="FILM_CELL_${pc.num}" points="${toPts(pc.points)}" fill="${sheet.film.color}" fill-opacity="0.22" stroke="#FF0000" stroke-width="0.1" />`)
    .join('\n');
  const labels = sheet.pieces
    .map((pc) => {
      const c = polyCentroid(pc.points);
      return `    <text x="${c.x.toFixed(2)}" y="${c.y.toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="monospace" font-size="4.2" fill="#0F172A">#${pc.num}</text>`;
    })
    .join('\n');
  const regSvg = showRegMarks ? buildSilhouetteRegMarksSvg(sheet.matW, sheet.matH, 10) : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${sheet.matW}mm" height="${sheet.matH}mm" viewBox="0 0 ${sheet.matW} ${sheet.matH}">
  <g id="CUT_FILM_RED_01MM">
${paths}
  </g>
  <g id="CELL_NUMBER_GUIDE">
${labels}
  </g>
  ${regSvg}
</svg>`;
}

export function buildSingleFilmSheetDxf(sheet) {
  const polylines = sheet.pieces.map((pc) => ({
    layer: 'CUT_OUTER',
    closed: true,
    points: pc.points
  }));
  return buildTrueSilhouetteDxfR12(polylines, sheet.matH || 300);
}

export function buildGlassMasterOrderSvg(doc, filmsMap, acrylicOutline, opts = {}) {
  const { includeFilmCutOffset = true, showRegMarks = false } = opts;
  const outline = acrylicOutline || [];
  const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW || 210, y: doc.boardH || 297 }]);
  const pad = 8;
  const w = Number((bb.w + pad * 2).toFixed(2));
  const h = Number((bb.h + pad * 2).toFixed(2));
  const ox = -bb.minX + pad;
  const oy = -bb.minY + pad;
  const toPts = (pts) => pts.map((p) => `${(p.x + ox).toFixed(2)},${(p.y + oy).toFixed(2)}`).join(' ');
  const leadCol = (GLASS_LEADLINE_COLORS.find((c) => c.id === doc.leadColorId) || GLASS_LEADLINE_COLORS[2]).hex;

  const cutSvg = outline.length >= 3
    ? `<polygon id="ACRYLIC_OUTER_CUT" points="${toPts(outline)}" fill="none" stroke="#FF0000" stroke-width="0.1" />`
    : '';
  const holesSvg = (doc.holes || [])
    .map((hl, i) => `<circle id="HOLE_${i + 1}" cx="${(hl.x + ox).toFixed(2)}" cy="${(hl.y + oy).toFixed(2)}" r="${((hl.diaMm || 3.5) / 2).toFixed(2)}" fill="none" stroke="#FF0000" stroke-width="0.1" />`)
    .join('\n    ');
  const cellsSvg = (doc.cells || [])
    .filter((c) => !c.hidden)
    .map((c, idx) => {
      const f = filmsMap[c.filmId] || GLASS_DEFAULT_FILMS[0];
      return `<polygon id="CELL_${c.num || idx + 1}_${f.code || 'FILM'}" points="${toPts(c.points)}" fill="${c.isMirror ? '#E2E8F0' : f.color}" fill-opacity="0.72" stroke="none" />`;
    })
    .join('\n    ');
  const filmCutSvg = includeFilmCutOffset
    ? (doc.cells || [])
        .filter((c) => !c.hidden && !c.isMirror && c.points?.length >= 3)
        .map((c, idx) => {
          const exp = offsetGlassPolygon(c.points, 1.5) || c.points;
          return `<polygon id="FILM_CUT_P15_${c.num || idx + 1}" points="${toPts(exp)}" fill="none" stroke="#0066FF" stroke-width="0.1" />`;
        })
        .join('\n    ')
    : '';
  const leadSvg = [
    ...(doc.cells || []).filter((c) => !c.hidden).map((c, idx) => `<polygon id="LEAD_CELL_${c.num || idx + 1}" points="${toPts(c.points)}" fill="none" stroke="${leadCol}" stroke-width="${doc.leadMm || 3}" stroke-linejoin="round" />`),
    ...(doc.extraLines || []).map((l, idx) => `<polyline id="LEAD_EXTRA_${idx + 1}" points="${toPts(l.points)}" fill="none" stroke="${leadCol}" stroke-width="${doc.leadMm || 3}" stroke-linecap="round" />`)
  ].join('\n    ');
  const regSvg = showRegMarks ? buildSilhouetteRegMarksSvg(w, h, 8) : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">
  <g id="01_GLASS_FILM_COLORS">
    ${cellsSvg}
  </g>
  <g id="02_FILM_CUT_PLUS_1_5MM_BLUE">
    ${filmCutSvg}
  </g>
  <g id="03_LEADLINE_GUIDE">
    ${leadSvg}
  </g>
  <g id="04_ACRYLIC_LASER_CUT_RED">
    ${cutSvg}
    ${holesSvg}
  </g>
  ${regSvg}
</svg>`;
}

export function buildGlassMasterOrderDxf(doc, acrylicOutline) {
  const outline = acrylicOutline || [];
  const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW || 210, y: doc.boardH || 297 }]);
  const polylines = [];
  if (outline.length >= 3) {
    polylines.push({ layer: 'CUT_OUTER', closed: true, points: outline });
  }
  (doc.holes || []).forEach((h) => {
    const r = (h.diaMm || 3.5) / 2;
    const pts = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r };
    });
    polylines.push({ layer: 'CUT_HOLES', closed: true, points: pts });
  });
  (doc.cells || []).filter((c) => !c.hidden).forEach((c) => {
    polylines.push({ layer: 'LEADLINE_CENTER', closed: true, points: c.points });
  });
  (doc.extraLines || []).forEach((ln) => {
    polylines.push({ layer: 'LEADLINE_CENTER', closed: false, points: ln.points });
  });
  return buildTrueSilhouetteDxfR12(polylines, Math.max(doc.boardH || 180, bb.maxY + 10));
}

export function buildGlassWorkshopPrintHtml({ doc, bom, qc, frontPngUrl, backPngUrl, brandTag = '@blossom_topper_' }) {
  const filmRowsHtml = (bom.filmRows || [])
    .map(
      (r, idx) => `
      <tr>
        <td style="text-align:center;font-weight:800;">${idx + 1}</td>
        <td><span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${r.film.color};border:1px solid #94a3b8;vertical-align:middle;margin-right:6px;"></span><b>${r.film.name}</b> <span style="color:#64748b;font-size:10px;">(${r.film.code || ''})</span></td>
        <td style="font-family:monospace;">#${r.cellNums.join(', #')}</td>
        <td style="text-align:right;font-family:monospace;font-weight:700;">${r.cutAreaCm2} cm²</td>
      </tr>`
    )
    .join('');

  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${doc.title} — 글라스아트 올인원 A4 1:1 키트</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; color: #0F172A; background: #F1F5F9; }
    .no-print { position: sticky; top: 0; z-index: 20; padding: 10px 18px; background: #0F172A; color: #FFFFFF; display: flex; justify-content: space-between; align-items: center; }
    .no-print button { padding: 8px 16px; border-radius: 8px; border: 0; background: #14B8A6; color: #0F172A; font-weight: 900; cursor: pointer; }
    .sheet { width: 210mm; height: 297mm; margin: 10px auto; background: #FFFFFF; page-break-after: always; overflow: hidden; position: relative; box-shadow: 0 10px 28px rgba(0,0,0,0.12); }
    .sheet img.full { width: 210mm; height: 297mm; object-fit: contain; display: block; }
    .manual { padding: 14mm 15mm; }
    .kicker { font-size: 10px; font-weight: 800; letter-spacing: 0.14em; color: #0F766E; font-family: monospace; }
    h1 { font-size: 20px; margin: 4px 0 6px; font-weight: 900; }
    .meta { font-size: 11px; color: #475569; margin-bottom: 12px; font-family: monospace; }
    .grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
    .card { border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px 10px; background: #F8FAFC; }
    .card .lbl { font-size: 10px; color: #64748B; font-weight: 700; }
    .card .val { font-size: 15px; font-weight: 900; font-family: monospace; margin-top: 2px; color: #0F172A; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px; }
    th, td { border-bottom: 1px solid #E2E8F0; padding: 6px 8px; text-align: left; }
    th { background: #F1F5F9; font-weight: 800; font-size: 10.5px; color: #334155; }
    .steps { border: 1px solid #CBD5E1; border-radius: 10px; padding: 12px 14px; background: #FAF9F6; }
    .steps h2 { margin: 0 0 8px; font-size: 13px; font-weight: 900; color: #0F766E; }
    .steps ol { margin: 0; padding-left: 18px; font-size: 11.5px; line-height: 1.65; color: #1E293B; }
    .steps li { margin-bottom: 4px; }
    .qc { margin-top: 10px; padding: 9px 12px; border-radius: 8px; background: #F0FDF4; border: 1px solid #BBF7D0; font-size: 11px; color: #166534; font-weight: 700; }
    @media print { body { background: #FFFFFF; } .no-print { display: none; } .sheet { margin: 0; box-shadow: none; } }
  </style></head><body>
  <div class="no-print">
    <span style="font-size:12px;font-weight:700;">인쇄 시 반드시 [배율 100% / 실제 크기 · 여백 없음]을 선택하세요 (3페이지 올인원: 앞면 납선 1:1 + 뒷면 반전 필름 1:1 + 작업지시서)</span>
    <button onclick="window.print()">A4 1:1 전체 인쇄 / PDF 저장</button>
  </div>
  <div class="sheet"><img class="full" src="${frontPngUrl}" alt="1P 앞면 납선 1:1 도안" /></div>
  <div class="sheet"><img class="full" src="${backPngUrl}" alt="2P 뒷면 좌우반전 필름 1:1 도안" /></div>
  <div class="sheet manual">
    <div class="kicker">BLOSSOM GLASS ART PRODUCTION SHEET · ${brandTag}</div>
    <h1>${doc.title} — 작업지시서 · 물량표 (BOM)</h1>
    <div class="meta">판재 ${doc.boardW}×${doc.boardH}mm (${bom.panels}면) · 납선 ${doc.leadMm}mm · 총 유리조각 ${bom.totalCellsAllPanels}셀 · 마이터 교차점 ${qc.miterJoints.length}개</div>
    <div class="grid4">
      <div class="card"><div class="lbl">납선 소요량 (+15%)</div><div class="val">${bom.totalLeadWithLossM} m</div></div>
      <div class="card"><div class="lbl">필름 재단 면적 (+1.5mm)</div><div class="val">${bom.totalFilmCm2} cm²</div></div>
      <div class="card"><div class="lbl">사용 시트지 색상</div><div class="val">${bom.filmRows.length} 색</div></div>
      <div class="card"><div class="lbl">추정 재료 원가</div><div class="val">${bom.estimatedCostKRW.toLocaleString()}원</div></div>
    </div>
    <table>
      <thead><tr><th style="width:36px;text-align:center;">No</th><th>시트지(유리 필름) 명칭</th><th>해당 셀 번호</th><th style="text-align:right;">재단 면적 (+1.5mm)</th></tr></thead>
      <tbody>${filmRowsHtml}</tbody>
    </table>
    <div class="steps">
      <h2>실전 글라스아트 제작 표준 공정 (도안 → 완성)</h2>
      <ol>
        <li><b>유리/아크릴 탈지 및 뒷면 도안 고정:</b> 투명 아크릴 보호필름을 양면 제거한 뒤 알코올 스왑으로 유분을 닦고, <b>[2페이지 뒷면 반전 도안]</b> 위에 아크릴 뒷면이 위로 오도록 마스킹테이프로 고정합니다.</li>
        <li><b>뒷면 컬러 시트지 재단 &amp; 기포 제거 부착:</b> 번호별 시트지를 납선 중심선보다 <b>사방 +1.5mm 크게</b> 재단(또는 실루엣 카메오 컷팅)해 붙이고, 헤라로 중앙→바깥쪽으로 밀어 미세 기포를 완벽히 제거합니다.</li>
        <li><b>앞면 뒤집기 &amp; 납선 시공 순서:</b> 아크릴을 뒤집어 <b>[1페이지 앞면 도안]</b>에 맞춘 뒤 <b>① 짧은 내부 곡선 → ② 내부 긴 직선/곡선 → ③ 외곽 테두리 프레임</b> 순으로 ${doc.leadMm}mm 납선을 부착합니다.</li>
        <li><b>45° 마이터 사선 커팅 &amp; 본폴더 압착:</b> 납선이 만나는 교차점(${qc.miterJoints.length}곳)은 겹쳐 두꺼워지지 않게 칼날로 정확히 45° 맞대기 커팅 후 본폴더(우드스틱)로 꾹 눌러 납선을 밀착 마감합니다.</li>
        <li><b>라이트테이블 투광 최종 검수:</b> 창가 자연광 또는 라이트패드 위에서 필름 틈새 빛샘과 기포를 확인한 뒤, 체인/O링 또는 프레임을 체결해 완성합니다.</li>
      </ol>
    </div>
    <div class="qc">품질 검수 요약 (QC ${qc.score}점): 최소 안전 곡률 R${qc.minRadiusMm}mm · 4선 십자(+) ${(qc.xJunctions || []).length}곳 · 30° 예각 ${(qc.acuteAngles || []).length}곳 · 급각 주의 ${qc.tightCorners.length}곳 · 초소형(&lt;1.2cm²) ${qc.tinyCells.length}개 · 마이터(●) ${qc.miterJoints.length}곳</div>
    <div style="margin-top:8px;padding:8px 12px;border-radius:8px;background:#FFFBEB;border:1px solid #FDE68A;font-size:10.5px;color:#92400E;font-weight:700;">
      📏 1:1 출력 검증 규칙: 도안 좌하단 L자 50mm×50mm 검수 바를 자로 측정했을 때 정확히 5.0cm가 아니면 인쇄 창에서 [용지에 맞춤]을 해제하고 반드시 [실제 크기 100%]로 다시 출력하세요. (A4 유효 필름 면적 390cm² 기준)
    </div>
  </div>
  </body></html>`;
}
