// src/components/BlossomDiyKitRenderer.js
// 블라썸토퍼 아틀리에 Pro v22.0 — 에디토리얼급 DIY 키트 A4 도안지 · 시트지 내역 키 · 실사 창가/테이블 Caustics 룩북 엔진
// - 빈 화면(백지 도안)에서 직접 그린 스마트 도형/납선 + 고도화 샘플 템플릿 모두 100% 실시간 연동
// - A4 DIY Kit Sheet: 50mm 실측 검정자 · 대형 번호 도안 · 완성 컬러 프리뷰 · 유리 조각/시트지 색상 키 테이블 · 300DPI PNG
// - 실사 룩북 & 홍보물 4종: 창가 원목 테이블 Caustics · 햇살 선캐처 투광 · 낮↔밤 점등 비교 · DIY 키트 구성 플랫레이 (조명 방위각/고도각 연동)
// - 슈링클스 A4 4-up DIY 키트 도안지 (수축 전 → 수축 후 비교도)

function hash2(x, y, seed = 1) {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return h - Math.floor(h);
}

function hexToRgb(hex = '#888888') {
  const c = String(hex).replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '8').slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbaHex(hex, a = 1) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

// =====================================================================
// 공용 스테인드글라스 아트워크 고정밀 렌더러 (백지 커스텀 + 샘플 템플릿 통합)
// =====================================================================
function drawGlassArtwork(ctx, doc, filmsMap, leadColorMap, opts = {}) {
  const {
    showNumbers = false,
    lineArtOnly = false,
    litMode = false,
    lightCore = '#FFF3C4',
    lightGlow = '#F59E0B',
    dimmerFactor = 0.85,
    customSegments = [],
    customShapes = [],
    photoOverlay = null,
    signText = 'OPEN',
    signSubText = 'BLOSSOM ATELIER',
    bubbleTexture = true
  } = opts;

  const bw = doc.baseW || 140;
  const bh = doc.baseH || 150;

  // 0. 백지 아크릴 판 외곽 베이스 (커스텀 도안 또는 빈 화면용)
  if (doc.plateBoundaryD) {
    const bp = new Path2D(doc.plateBoundaryD);
    ctx.save();
    if (!lineArtOnly) {
      ctx.fillStyle = litMode ? 'rgba(248, 252, 255, 0.34)' : 'rgba(240, 247, 250, 0.42)';
      ctx.fill(bp);
    }
    ctx.strokeStyle = lineArtOnly ? '#334155' : 'rgba(71, 85, 105, 0.52)';
    ctx.lineWidth = lineArtOnly ? 1.1 : 1.5;
    ctx.stroke(bp);
    ctx.restore();
  }

  const paintGlassPath = (p2d, fm, seedNum) => {
    ctx.save();
    if (lineArtOnly) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fill(p2d);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.05;
      ctx.stroke(p2d);
    } else {
      ctx.fillStyle = fm.color || '#94A3B8';
      ctx.globalAlpha = fm.type === 'opaque' ? 0.96 : litMode ? 0.91 : 0.80;
      ctx.fill(p2d);
      ctx.clip(p2d);

      // 실제 유리 물결(Waterglass) · 스트릭 마블 · 글루칩 서리 질감
      if (bubbleTexture && fm.type !== 'opaque') {
        ctx.strokeStyle = 'rgba(255,255,255,0.26)';
        ctx.lineWidth = 0.85;
        for (let w = 0; w < 8; w++) {
          const wy = (w / 8) * bh;
          ctx.beginPath();
          ctx.moveTo(0, wy);
          ctx.bezierCurveTo(bw * 0.32, wy - 4.5, bw * 0.68, wy + 4.5, bw, wy);
          ctx.stroke();
        }
        if (fm.type === 'marble' && fm.color2) {
          ctx.strokeStyle = rgbaHex(fm.color2, 0.42);
          ctx.lineWidth = 2.4;
          for (let m = 0; m < 5; m++) {
            const my = (m / 5) * bh + 8;
            ctx.beginPath();
            ctx.moveTo(-6, my);
            ctx.bezierCurveTo(bw * 0.4, my - 12, bw * 0.7, my + 12, bw + 6, my - 4);
            ctx.stroke();
          }
        }
        if (fm.type === 'waterglass' || fm.type === 'gluechip' || fm.type === 'transparent') {
          for (let b = 0; b < 16; b++) {
            const bx = hash2(b, 1, seedNum) * bw;
            const by = hash2(b, 2, seedNum) * bh;
            const br = 0.8 + hash2(b, 3, seedNum) * 2.1;
            ctx.fillStyle = b % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.06)';
            ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      if (litMode && fm.type !== 'opaque') {
        const g = ctx.createRadialGradient(bw * 0.5, bh * 0.45, 3, bw * 0.5, bh * 0.5, bw * 0.78);
        g.addColorStop(0, rgbaHex(lightCore, 0.50 * dimmerFactor));
        g.addColorStop(0.62, rgbaHex(lightGlow, 0.16 * dimmerFactor));
        g.addColorStop(1, 'rgba(0,0,0,0.14)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, bw, bh);
      }
    }
    ctx.restore();
  };

  // 1. 유리 셀 (사진 변환 오버레이 or 벡터 셀)
  if (photoOverlay?.albedoImg) {
    ctx.save();
    ctx.globalAlpha = lineArtOnly ? 0.18 : 0.92;
    ctx.drawImage(photoOverlay.albedoImg, 0, 0, bw, bh);
    if (photoOverlay.edgeImg) ctx.drawImage(photoOverlay.edgeImg, 0, 0, bw, bh);
    ctx.restore();
  } else {
    (doc.cells || []).forEach((c) => {
      const fm = filmsMap[c.filmId] || { color: '#94A3B8', type: 'translucent' };
      paintGlassPath(new Path2D(c.d), fm, c.order || 1);
    });
  }

  // 거울 영역
  if (doc.isMirror || doc.lifestyleId === 'mirror_frame') {
    ctx.save();
    const mp = new Path2D('M 38 158 L 38 78 A 34 34 0 0 1 106 78 L 106 158 Z');
    const mg = ctx.createLinearGradient(38, 42, 106, 158);
    mg.addColorStop(0, '#CBD5E1');
    mg.addColorStop(0.42, '#FFFFFF');
    mg.addColorStop(0.58, '#F1F5F9');
    mg.addColorStop(1, '#94A3B8');
    ctx.fillStyle = lineArtOnly ? '#F8FAFC' : mg;
    ctx.fill(mp);
    if (!lineArtOnly) {
      ctx.save();
      ctx.clip(mp);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(26, 130); ctx.lineTo(114, 52); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // 매장 안내판 문구
  if (doc.lifestyleId === 'store_sign') {
    ctx.save();
    ctx.fillStyle = '#18181B';
    ctx.font = '900 22px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(signText || 'OPEN', bw / 2, bh * 0.51);
    ctx.font = '700 7.2px "Pretendard", sans-serif';
    ctx.fillStyle = '#52525B';
    ctx.fillText(signSubText || 'BLOSSOM ATELIER', bw / 2, bh * 0.65);
    ctx.restore();
  }

  // 커스텀 스마트 도형 (백지에서 직접 그린 유리 셀!)
  customShapes.forEach((sh, idx) => {
    const fm = sh.filmId ? filmsMap[sh.filmId] : { color: sh.fillHex || '#7DD3FC', type: 'translucent' };
    if (sh.fillHex !== 'none') {
      paintGlassPath(new Path2D(sh.svgD), fm, idx + 40);
    }
  });

  // 2. 납선 (3D 베벨 메탈 반사)
  const strokeLead = (pathObj, wMm, colorId) => {
    const col = leadColorMap[colorId] || { hex: '#64748B', hi: '#FFFFFF', lo: '#18181B' };
    const sw = lineArtOnly ? Math.max(1.15, (wMm || 3) * 0.42) : Math.max(1.65, (wMm || 3) * 0.62);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = lineArtOnly ? '#0F172A' : col.lo;
    ctx.lineWidth = sw + (lineArtOnly ? 0 : 0.65);
    ctx.stroke(pathObj);
    if (!lineArtOnly) {
      ctx.strokeStyle = litMode ? '#1F2127' : col.hex;
      ctx.lineWidth = sw * 0.64;
      ctx.stroke(pathObj);
      ctx.strokeStyle = rgbaHex(col.hi, litMode ? 0.34 : 0.72);
      ctx.lineWidth = Math.max(0.38, sw * 0.18);
      ctx.stroke(pathObj);
    }
    ctx.restore();
  };

  (doc.leads || []).forEach((l) => strokeLead(new Path2D(l.d), l.widthMm, l.colorId));
  customShapes.forEach((sh) => strokeLead(new Path2D(sh.svgD), sh.widthMm || 3.0, sh.colorId || doc.defaultLeadColor || 'silver'));
  customSegments.forEach((seg) => {
    const p = new Path2D();
    p.moveTo(seg.x1, seg.y1);
    if (seg.kind === 'quad') p.quadraticCurveTo(seg.cx, seg.cy, seg.x2, seg.y2);
    else p.lineTo(seg.x2, seg.y2);
    strokeLead(p, seg.widthMm || 3.0, seg.colorId || doc.defaultLeadColor || 'silver');
  });

  // 3. 번호 매김 배지
  if (showNumbers) {
    const drawBadge = (x, y, num, accent = '#0F172A') => {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 0.6; ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = '800 5.1px ui-monospace, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), x, y + 0.25);
      ctx.restore();
    };
    (doc.cells || []).forEach((c) => {
      if (c.labelPos) drawBadge(c.labelPos[0], c.labelPos[1], c.order, '#1E293B');
    });
    customShapes.forEach((sh) => {
      if (sh.numberTag != null && sh.cx != null && sh.cy != null) {
        drawBadge(sh.cx, sh.cy, sh.numberTag, '#0F766E');
      }
    });
  }
}

// =====================================================================
// [1] 에디토리얼급 글라스아트 DIY 키트 A4 도안지 렌더러 (840×1188px · 2x 300DPI급)
// =====================================================================
export function renderGlassDiyKitSheetCanvas(canvas, doc, filmsMap, leadColorMap, leadAnalytics, opts = {}) {
  if (!canvas || !doc) return;
  const scaleFactor = opts.hiRes ? 2 : Math.min(2, window.devicePixelRatio || 1);
  const W = 840;
  const H = 1188;
  if (canvas.width !== W * scaleFactor || canvas.height !== H * scaleFactor) {
    canvas.width = W * scaleFactor;
    canvas.height = H * scaleFactor;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(scaleFactor, scaleFactor);

  const {
    posterTheme = 'linen_atelier', // 'linen_atelier' | 'ocean_pastel' | 'clean_print'
    realW = doc.baseW,
    realH = doc.baseH,
    panelCount = 1,
    lifestyleName = '글라스아트 DIY 키트',
    chainLengthCm = 15,
    brandTag = '@blossom_topper_',
    kitSubtitle = 'BLOSSOM ATELIER · STAINED GLASS PATTERN SHEET',
    customSegments = [],
    customShapes = [],
    photoOverlay = null,
    signText = 'OPEN',
    signSubText = 'BLOSSOM ATELIER',
    lineArtMode = false
  } = opts;

  // 1. 에디토리얼 배경 (과한 박스 테두리 제거 · 섬세한 톤 계층)
  if (posterTheme === 'clean_print') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
  } else if (posterTheme === 'ocean_pastel') {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#FCF8F0');
    bg.addColorStop(0.55, '#F5F7FA');
    bg.addColorStop(1, '#E6F4F9');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(125,211,252,0.22)';
    ctx.beginPath();
    ctx.moveTo(W * 0.60, 0);
    ctx.quadraticCurveTo(W * 0.68, 125, W * 0.84, 165);
    ctx.quadraticCurveTo(W * 0.94, 195, W, 270);
    ctx.lineTo(W, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#F7F4EE');
    bg.addColorStop(1, '#EFEAE0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  // 상단 에디토리얼 마스트헤드
  ctx.fillStyle = '#0F766E';
  ctx.font = '800 10.5px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(kitSubtitle, W / 2, 34);

  ctx.fillStyle = '#18181B';
  ctx.font = '900 29px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(`${doc.name}`, W / 2, 68);

  ctx.fillStyle = '#64748B';
  ctx.font = '600 12.5px "Pretendard", sans-serif';
  ctx.fillText(`${lifestyleName} (${panelCount}면)  ·  실측 ${realW} × ${realH} mm  ·  A4 1:1 출력 규격`, W / 2, 92);

  // 2. 중앙 A4 화이트 시트 (부드러운 1-레이어 그림자 · 얇은 헤어라인)
  const cardX = 36, cardY = 112, cardW = W - 72, cardH = H - 204;
  ctx.save();
  if (posterTheme !== 'clean_print') {
    ctx.shadowColor = 'rgba(24, 24, 27, 0.08)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.roundRect(cardX, cardY, cardW, cardH, 8); ctx.fill();
  ctx.restore();

  if (posterTheme === 'clean_print') {
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.strokeRect(cardX, cardY, cardW, cardH);
  }

  // 미세 도트 그리드 (상단 도안 영역만 은은하게)
  ctx.fillStyle = '#E2E8F0';
  for (let gx = cardX + 24; gx < cardX + cardW - 16; gx += 20) {
    for (let gy = cardY + 24; gy < cardY + 610; gy += 20) {
      ctx.beginPath(); ctx.arc(gx, gy, 0.9, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 시트 상단 스펙 헤어라인 바
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F766E';
  ctx.font = '800 11.5px ui-monospace, monospace';
  ctx.fillText(`LEAD ${doc.defaultLeadMm || 3.0}mm  |  EST. ${leadAnalytics?.totalWithMarginCm || 0}cm (+15%)`, cardX + 24, cardY + 30);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#475569';
  ctx.font = '700 11.5px ui-monospace, monospace';
  const hwCallout = doc.lifestyleId === 'flat_suncatcher' || doc.lifestyleId === 'store_sign'
    ? `CHAIN ${chainLengthCm}cm · A4 (210×297mm)`
    : `${panelCount} PANELS · A4 (210×297mm)`;
  ctx.fillText(hwCallout, cardX + cardW - 24, cardY + 30);

  // 3. 중앙 메인 도안 렌더링
  const artAreaY = cardY + 52;
  const artAreaH = 532;
  const artScale = Math.min((cardW - 96) / (doc.baseW || 140), (artAreaH - 36) / (doc.baseH || 150));
  const artW = (doc.baseW || 140) * artScale;
  const artH = (doc.baseH || 150) * artScale;
  const artX = cardX + (cardW - artW) / 2;
  const artY = artAreaY + (artAreaH - artH) / 2;

  if (doc.lifestyleId === 'flat_suncatcher' || doc.lifestyleId === 'store_sign') {
    ctx.save();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(artX + artW * 0.28, artY + 12);
    ctx.lineTo(W / 2, artY - 24);
    ctx.lineTo(artX + artW * 0.72, artY + 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(artX, artY);
  ctx.scale(artScale, artScale);
  drawGlassArtwork(ctx, doc, filmsMap, leadColorMap, {
    showNumbers: true,
    lineArtOnly: lineArtMode,
    litMode: false,
    customSegments,
    customShapes,
    photoOverlay,
    signText,
    signSubText,
    bubbleTexture: true
  });
  ctx.restore();

  // 실측 가로 치수선
  const dimY = artY + artH + 18;
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(artX, dimY); ctx.lineTo(artX + artW, dimY);
  ctx.moveTo(artX, dimY - 4); ctx.lineTo(artX, dimY + 4);
  ctx.moveTo(artX + artW, dimY - 4); ctx.lineTo(artX + artW, dimY + 4);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(W / 2 - 64, dimY - 9, 128, 18);
  ctx.fillStyle = '#18181B';
  ctx.font = '800 11.5px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`W ${realW}mm × H ${realH}mm`, W / 2, dimY + 4);

  // 깔끔한 수평 헤어라인
  const splitY = cardY + 616;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cardX + 24, splitY); ctx.lineTo(cardX + cardW - 24, splitY); ctx.stroke();

  // 4. 하단 좌측: 완성 컬러 미리보기 (깔끔한 톤 매트, 박스선 최소화)
  const miniX = cardX + 24;
  const miniY = splitY + 18;
  const miniW = 242;
  const miniH = 294;
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath(); ctx.roundRect(miniX, miniY, miniW, miniH, 10); ctx.fill();

  ctx.fillStyle = '#0F766E';
  ctx.font = '800 11px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('COLOR PREVIEW', miniX + 14, miniY + 22);

  const ms = Math.min((miniW - 32) / (doc.baseW || 140), (miniH - 58) / (doc.baseH || 150));
  ctx.save();
  ctx.translate(miniX + (miniW - (doc.baseW || 140) * ms) / 2, miniY + 34 + (miniH - 46 - (doc.baseH || 150) * ms) / 2);
  ctx.scale(ms, ms);
  drawGlassArtwork(ctx, doc, filmsMap, leadColorMap, {
    showNumbers: false,
    lineArtOnly: false,
    litMode: true,
    customSegments,
    customShapes,
    photoOverlay,
    signText,
    signSubText,
    bubbleTexture: true
  });
  ctx.restore();

  // 5. 하단 우측: 유리 조각 색상 키 · 시트지 내역 (템플릿 셀 + 백지 커스텀 도형 자동 합산!)
  const keyX = miniX + miniW + 26;
  const keyY = splitY + 18;
  const keyW = cardX + cardW - 24 - keyX;

  ctx.fillStyle = '#18181B';
  ctx.font = '900 14px "Pretendard", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('유리 조각 색상 키 · 시트지 내역', keyX, keyY + 16);

  // 필름별 그룹 집계 (번호 목록을 깔끔하게 묶어 표기: 예 [1, 4] 로즈 핑크 · GF-101)
  const grouped = new Map();
  const pushItem = (num, filmId, fallbackHex, partName) => {
    const fm = filmsMap[filmId] || { id: filmId || fallbackHex, code: 'CUSTOM', name: '커스텀 시트지', color: fallbackHex || '#7DD3FC', type: 'translucent' };
    const k = fm.id || fm.color;
    if (!grouped.has(k)) grouped.set(k, { film: fm, nums: [], names: [] });
    const g = grouped.get(k);
    g.nums.push(num);
    if (partName && !g.names.includes(partName)) g.names.push(partName);
  };
  (doc.cells || []).forEach((c) => pushItem(c.order, c.filmId, null, c.name));
  customShapes.forEach((sh, i) => {
    if (sh.fillHex !== 'none') pushItem(sh.numberTag || i + 1, sh.filmId, sh.fillHex, sh.label || '직접 그린 셀');
  });

  const rows = Array.from(grouped.values()).slice(0, 10);
  if (rows.length === 0) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 12px "Pretendard", sans-serif';
    ctx.fillText('2D CAD 탭에서 스마트 펜 또는 도형으로 유리 영역을 그리면', keyX, keyY + 56);
    ctx.fillText('사용된 시트지 번호와 색상 키가 이곳에 자동 정리됩니다.', keyX, keyY + 76);
  } else {
    const rowH = Math.min(27, Math.floor(262 / Math.max(1, rows.length)));
    rows.forEach((item, idx) => {
      const ry = keyY + 32 + idx * rowH;
      // 컬러 스와치
      ctx.fillStyle = item.film.color;
      ctx.beginPath(); ctx.roundRect(keyX, ry, 19, 19, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.22)'; ctx.lineWidth = 0.8; ctx.stroke();

      // 번호 리스트
      const numLabel = item.nums.slice(0, 4).join(',');
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 11.5px "Pretendard", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`[${numLabel}]  ${item.film.name}`, keyX + 27, ry + 13.5);

      ctx.fillStyle = '#64748B';
      ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${item.names[0]?.slice(0, 10) || ''} · ${item.film.code}`, keyX + keyW, ry + 13.5);

      if (idx < rows.length - 1) {
        ctx.strokeStyle = '#F1F5F9';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(keyX, ry + rowH - 3); ctx.lineTo(keyX + keyW, ry + rowH - 3); ctx.stroke();
      }
    });
  }

  // 6. A4 카드 하단 50mm 실측 검정자 + 브랜드 서명
  const barY = cardY + cardH - 40;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cardX + 24, barY - 8); ctx.lineTo(cardX + cardW - 24, barY - 8); ctx.stroke();

  // 실제 50mm 비율 검정자 (A4 210mm = 840px -> 1mm = 4px -> 50mm = 200px)
  const rx0 = cardX + 24;
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(rx0, barY + 14); ctx.lineTo(rx0 + 200, barY + 14);
  for (let m = 0; m <= 50; m += 10) {
    ctx.moveTo(rx0 + m * 4, barY + 14);
    ctx.lineTo(rx0 + m * 4, barY + (m % 50 === 0 ? 5 : 9));
  }
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.font = '700 9.5px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('1:1 SCALE CHECK  50mm (5cm)', rx0, barY + 3);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F766E';
  ctx.font = '800 11px ui-monospace, monospace';
  ctx.fillText(`${brandTag}  ·  ${rows.length} FILMS / ${doc.defaultLeadMm || 3}mm LEAD`, cardX + cardW - 24, barY + 13);

  // 7. 포스터 최하단 제작 가이드
  const footY = cardY + cardH + 24;
  ctx.fillStyle = '#334155';
  ctx.font = '600 11.5px "Pretendard", sans-serif';
  ctx.textAlign = 'left';
  const notes = [
    '01. 투명 아크릴 보호필름 제거 후 도안 위에 고정 → 번호에 맞는 시트지를 뒷면에 +1.5mm 여유 부착 (헤라 기포 제거)',
    '02. 앞면 내부 짧은 선 → 곡선 → 외곽 테두리 순으로 납선 시공 · 교차점 45° 사선 컷팅 후 본폴더 압착',
    `03. 완성 후 창가 자연광 또는 LED 조명 아래서 컬러 빛투사(Caustics)를 감상하세요 (${brandTag})`
  ];
  notes.forEach((n, i) => ctx.fillText(n, 42, footY + i * 19));

  ctx.restore();
}

// =====================================================================
// [2] 실사 확인용 · 홍보물 룩북 렌더러 (창가 원목 테이블 / 햇살 선캐처 / 낮밤 비교 / 키트 플랫레이)
// =====================================================================
export function renderGlassPromoShowcaseCanvas(canvas, doc, filmsMap, leadColorMap, leadAnalytics, opts = {}) {
  if (!canvas || !doc) return;
  const {
    sceneId = 'window_table',
    aspect = '4:5',
    lightAngleDeg = 38,
    lightElevDeg = 42,
    dimmerPct = 88,
    activeLight = { name: '2700K 전구색', core: '#FFF3C4', glow: '#F59E0B' },
    realW = doc.baseW,
    realH = doc.baseH,
    panelCount = 1,
    lifestyleName = '글라스아트',
    promoHeadline = '',
    promoSubline = '원데이 클래스 · DIY 키트 주문 제작 (@blossom_topper_)',
    customSegments = [],
    customShapes = [],
    photoOverlay = null,
    signText = 'OPEN',
    signSubText = 'BLOSSOM ATELIER',
    hiRes = false
  } = opts;

  const W = 720;
  const H = aspect === '1:1' ? 720 : aspect === '9:16' ? 1120 : 900;
  const dpr = hiRes ? 1.5 : Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const dim = (dimmerPct || 85) / 100;
  const radAngle = ((lightAngleDeg - 90) * Math.PI) / 180;
  const elevFactor = Math.max(0.28, Math.min(1.55, 54 / Math.max(18, lightElevDeg)));

  if (sceneId === 'window_table') {
    // 창가 자연광 배경
    const sky = ctx.createLinearGradient(0, 0, W, H * 0.72);
    sky.addColorStop(0, '#EDF5FA');
    sky.addColorStop(0.55, '#FAFAF8');
    sky.addColorStop(1, '#FDF6EA');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 아웃포커싱 창틀
    ctx.fillStyle = '#D5DCE2';
    ctx.fillRect(0, 0, 44, H * 0.75);
    ctx.fillRect(W - 48, 0, 48, H * 0.75);

    // 천연 오크 원목 테이블
    const tblY = H * 0.73;
    const wood = ctx.createLinearGradient(0, tblY, 0, H);
    wood.addColorStop(0, '#E8D6BC');
    wood.addColorStop(0.5, '#D7B990');
    wood.addColorStop(1, '#BA9566');
    ctx.fillStyle = wood;
    ctx.fillRect(0, tblY, W, H - tblY);

    ctx.strokeStyle = 'rgba(110,74,38,0.11)';
    ctx.lineWidth = 1.4;
    for (let g = 0; g < 18; g++) {
      const gy = tblY + (g / 18) * (H - tblY);
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.bezierCurveTo(W * 0.35, gy + 4, W * 0.7, gy - 4, W, gy); ctx.stroke();
    }

    const frameW = Math.min(W - 116, 496);
    const frameH = Math.min(tblY - 58, 558);
    const fx = (W - frameW) / 2;
    const fy = tblY - frameH + 8;

    // 실시간 조명 방위각/고도각 연동 원목 테이블 컬러 투사 (Caustics!)
    ctx.save();
    const shiftX = Math.cos(radAngle) * 105 * elevFactor;
    const stretchY = 115 * elevFactor;
    ctx.beginPath(); ctx.rect(0, tblY, W, H - tblY); ctx.clip();
    ctx.filter = 'blur(11px)';
    ctx.globalAlpha = 0.58 * dim;
    ctx.translate(W / 2 + shiftX, tblY + 6);
    ctx.transform(1.06, 0, Math.cos(radAngle) * 0.45, stretchY / Math.max(100, frameH), -frameW / 2, 0);
    const scC = Math.min((frameW - 40) / (doc.baseW || 140), (frameH - 60) / (doc.baseH || 150));
    ctx.translate((frameW - (doc.baseW || 140) * scC) / 2, 16);
    ctx.scale(scC, scC);
    drawGlassArtwork(ctx, doc, filmsMap, leadColorMap, {
      litMode: true, dimmerFactor: dim, customSegments, customShapes, photoOverlay, signText, signSubText, bubbleTexture: false
    });
    ctx.restore();

    // 패널 접지 그림자
    ctx.fillStyle = 'rgba(42,28,16,0.24)';
    ctx.fillRect(fx - 3, tblY + 4, frameW + 6, 7);

    // 워터버블 글라스 패널 + 얇은 메탈 프레임
    ctx.save();
    ctx.fillStyle = 'rgba(244,249,252,0.74)';
    ctx.fillRect(fx, fy, frameW, frameH);
    for (let i = 0; i < 150; i++) {
      const bx = fx + hash2(i, 1, 9) * frameW;
      const by = fy + hash2(i, 2, 9) * frameH;
      const br = 2 + hash2(i, 3, 9) * 5.5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.44)' : 'rgba(148,163,184,0.16)';
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    }

    const artS = Math.min((frameW - 44) / (doc.baseW || 140), (frameH - 108) / (doc.baseH || 150));
    ctx.save();
    ctx.translate(fx + (frameW - (doc.baseW || 140) * artS) / 2, fy + 24 + (frameH - 96 - (doc.baseH || 150) * artS) / 2);
    ctx.scale(artS, artS);
    drawGlassArtwork(ctx, doc, filmsMap, leadColorMap, {
      showNumbers: false, litMode: true, lightCore: '#FFFFFF', lightGlow: activeLight.glow,
      dimmerFactor: dim * 0.85, customSegments, customShapes, photoOverlay, signText, signSubText, bubbleTexture: true
    });
    ctx.restore();

    // 하단 갤러리 캡션 바
    ctx.fillStyle = 'rgba(255,253,250,0.93)';
    ctx.fillRect(fx + 4, fy + frameH - 62, frameW - 8, 58);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(fx, fy + frameH - 62); ctx.lineTo(fx + frameW, fy + frameH - 62); ctx.stroke();

    ctx.fillStyle = '#18181B';
    ctx.font = '800 19px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(promoHeadline || `${doc.name}`, W / 2, fy + frameH - 35);
    ctx.fillStyle = '#64748B';
    ctx.font = '600 12px "Pretendard", sans-serif';
    ctx.fillText(promoSubline, W / 2, fy + frameH - 14);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.strokeRect(fx, fy, frameW, frameH);
    ctx.restore();

  } else if (sceneId === 'suncatcher_sunlight') {
    const sunX = W * 0.5 + Math.cos(radAngle) * 180;
    const sunY = H * 0.24 + Math.sin(radAngle) * 80;
    const bg = ctx.createRadialGradient(sunX, sunY, 30, W * 0.5, H * 0.45, W * 0.85);
    bg.addColorStop(0, '#FFFDF4');
    bg.addColorStop(0.38, '#F6E9D7');
    bg.addColorStop(0.78, '#D8C7B4');
    bg.addColorStop(1, '#A69076');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const sillY = H * 0.78;
    ctx.fillStyle = '#C9A77C';
    ctx.fillRect(0, sillY, W, H - sillY);
    ctx.fillStyle = '#E4CBA6';
    ctx.fillRect(0, sillY, W, 16);

    // 햇살 투과 컬러 Caustics
    ctx.save();
    ctx.filter = 'blur(14px)';
    ctx.globalAlpha = 0.60 * dim;
    const cxP = W * 0.5 - Math.cos(radAngle) * 90 * elevFactor;
    const cyP = H * 0.76;
    const cellCols = [
      ...(doc.cells || []).map((c) => filmsMap[c.filmId]?.color),
      ...customShapes.map((sh) => filmsMap[sh.filmId]?.color || sh.fillHex)
    ].filter(Boolean);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = cellCols[i % Math.max(1, cellCols.length)] || '#7DD3FC';
      ctx.beginPath();
      ctx.ellipse(cxP + (i - 4) * 30, cyP + Math.sin(i * 1.4) * 24, 34, 17, (lightAngleDeg * Math.PI) / 180, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const sc = Math.min(360 / (doc.baseW || 140), 380 / (doc.baseH || 150));
    const dw = (doc.baseW || 140) * sc;
    const dh = (doc.baseH || 150) * sc;
    const dx = (W - dw) / 2;
    const dy = H * 0.44 - dh / 2;

    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(dx + dw * 0.25, dy + 22);
    ctx.lineTo(W / 2, dy - 110);
    ctx.lineTo(dx + dw * 0.75, dy + 22);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(W / 2, dy - 6, 13, 0, Math.PI * 2); ctx.stroke();

    ctx.save();
    ctx.shadowColor = 'rgba(255,236,179,0.52)';
    ctx.shadowBlur = 26;
    ctx.translate(dx, dy);
    ctx.scale(sc, sc);
    drawGlassArtwork(ctx, doc, filmsMap, leadColorMap, {
      litMode: true, lightCore: '#FFFDF0', lightGlow: '#FDE68A', dimmerFactor: dim,
      customSegments, customShapes, photoOverlay, signText, signSubText, bubbleTexture: true
    });
    ctx.restore();

    ctx.fillStyle = 'rgba(24,24,27,0.74)';
    ctx.beginPath(); ctx.roundRect(42, H - 94, W - 84, 64, 14); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 19px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(promoHeadline || `${doc.name} · 햇살 선캐처`, W / 2, H - 62);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 12px "Pretendard", sans-serif';
    ctx.fillText(`조명각 ${lightAngleDeg}° · 고도 ${lightElevDeg}° · 실측 ${realW}×${realH}mm · ${promoSubline}`, W / 2, H - 40);

  } else if (sceneId === 'acrylic_tissue') {
    // IMG_2138 스타일: 투명 아크릴 큐브 티슈케이스 + 상단 티슈 웨이브 + 전면 스테인드글라스!
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#F7F5F0');
    bg.addColorStop(1, '#E9E2D8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const tblY = H * 0.78;
    const wood = ctx.createLinearGradient(0, tblY, 0, H);
    wood.addColorStop(0, '#E3C9A3');
    wood.addColorStop(1, '#C4A072');
    ctx.fillStyle = wood;
    ctx.fillRect(0, tblY, W, H - tblY);

    const bw = 388;
    const bh = 376;
    const bx = (W - bw) / 2;
    const by = tblY - bh + 10;

    // 상단 티슈 실루엣
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.08)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 74, by + 8);
    ctx.bezierCurveTo(W / 2 - 86, by - 94, W / 2 + 18, by - 122, W / 2 + 114, by - 58);
    ctx.bezierCurveTo(W / 2 + 76, by - 14, W / 2 + 62, by + 6, W / 2 + 48, by + 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 아크릴 큐브 그림자 & 투명 본체
    ctx.save();
    ctx.shadowColor = 'rgba(30,24,18,0.22)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = 'rgba(248,252,255,0.62)';
    ctx.strokeStyle = 'rgba(148,163,184,0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18); ctx.fill(); ctx.stroke();
    ctx.restore();

    // 내부 티슈 롤 은은한 비침
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.beginPath(); ctx.roundRect(bx + 36, by + 32, bw - 72, bh - 56, 12); ctx.fill();

    // 전면 스테인드글라스 아트워크
    const artS = Math.min((bw - 36) / (doc.baseW || 140), (bh - 36) / (doc.baseH || 150));
    ctx.save();
    ctx.translate(bx + (bw - (doc.baseW || 140) * artS) / 2, by + (bh - (doc.baseH || 150) * artS) / 2);
    ctx.scale(artS, artS);
    drawGlassArtwork(ctx, doc, filmsMap, leadColorMap, {
      litMode: true, dimmerFactor: dim * 0.82, customSegments, customShapes, photoOverlay, signText, signSubText, bubbleTexture: true
    });
    ctx.restore();

    // 아크릴 유광 대각선 하이라이트
    const sheen = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    sheen.addColorStop(0, 'rgba(255,255,255,0.46)');
    sheen.addColorStop(0.32, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.18)');
    ctx.fillStyle = sheen;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18); ctx.fill();

    ctx.fillStyle = '#18181B';
    ctx.font = '900 22px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(promoHeadline || `${doc.name} · 아크릴 티슈케이스`, W / 2, H - 72);
    ctx.fillStyle = '#57534E';
    ctx.font = '600 13px "Pretendard", sans-serif';
    ctx.fillText(`실측 ${realW}×${realH}mm · ${promoSubline}`, W / 2, H - 44);

  } else if (sceneId === 'day_night_split') {
    const drawHalf = (isNight) => {
      ctx.fillStyle = isNight ? '#0B0E17' : '#F4F7FA';
      ctx.fillRect(0, 0, W, H);
      if (isNight) {
        const ng = ctx.createRadialGradient(W / 2, H * 0.44, 20, W / 2, H * 0.44, W * 0.56);
        ng.addColorStop(0, rgbaHex(activeLight.glow, 0.44 * dim));
        ng.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ng;
        ctx.fillRect(0, 0, W, H);
      }
      const sc = Math.min(430 / (doc.baseW || 140), 480 / (doc.baseH || 150));
      const dw = (doc.baseW || 140) * sc;
      const dh = (doc.baseH || 150) * sc;
      ctx.save();
      ctx.translate((W - dw) / 2, H * 0.44 - dh / 2);
      ctx.scale(sc, sc);
      drawGlassArtwork(ctx, doc, filmsMap, leadColorMap, {
        litMode: isNight, lightCore: activeLight.core, lightGlow: activeLight.glow, dimmerFactor: dim,
        customSegments, customShapes, photoOverlay, signText, signSubText, bubbleTexture: true
      });
      ctx.restore();
    };

    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W / 2, H); ctx.clip(); drawHalf(false); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(W / 2, 0, W / 2, H); ctx.clip(); drawHalf(true); ctx.restore();

    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H - 126); ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(24, 24, 126, 30, 15); ctx.fill();
    ctx.fillStyle = '#1E293B'; ctx.font = '800 12.5px "Pretendard", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('DAY · 자연광', 87, 43);

    ctx.fillStyle = 'rgba(245,158,11,0.92)'; ctx.beginPath(); ctx.roundRect(W - 174, 24, 150, 30, 15); ctx.fill();
    ctx.fillStyle = '#0F172A'; ctx.fillText(`NIGHT · ${activeLight.name.split(' ')[0]}`, W - 99, 43);

    ctx.fillStyle = '#111827';
    ctx.fillRect(0, H - 126, W, 126);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 23px "Pretendard", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(promoHeadline || `${doc.name} — 낮과 밤의 두 가지 빛`, W / 2, H - 74);
    ctx.fillStyle = '#94A3B8'; ctx.font = '600 13px "Pretendard", sans-serif';
    ctx.fillText(`${lifestyleName} (${panelCount}면) · 실측 ${realW}×${realH}mm · ${promoSubline}`, W / 2, H - 38);

  } else {
    // DIY 키트 구성품 홍보물 (에디토리얼 플랫레이 — 무거운 테두리 제거)
    ctx.fillStyle = '#F8F6F1';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(0, 0, W, 7);

    ctx.fillStyle = '#18181B';
    ctx.font = '900 26px "Pretendard", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(promoHeadline || `${doc.name} DIY 키트`, 42, 64);
    ctx.fillStyle = '#64748B';
    ctx.font = '600 13.5px "Pretendard", sans-serif';
    ctx.fillText(`${lifestyleName} (${panelCount}면) · 실측 ${realW}×${realH}mm · 초보자도 1시간 내 완성하는 올인원 키트`, 42, 92);

    // 좌측 작품 프리뷰
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.roundRect(42, 118, 318, 396, 14); ctx.fill();
    const sc = Math.min(260 / (doc.baseW || 140), 305 / (doc.baseH || 150));
    ctx.save();
    ctx.translate(42 + (318 - (doc.baseW || 140) * sc) / 2, 142 + (318 - (doc.baseH || 150) * sc) / 2);
    ctx.scale(sc, sc);
    drawGlassArtwork(ctx, doc, filmsMap, leadColorMap, {
      litMode: true, dimmerFactor: 0.78, customSegments, customShapes, photoOverlay, signText, signSubText, bubbleTexture: true
    });
    ctx.restore();
    ctx.fillStyle = '#0F766E'; ctx.font = '800 11.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('FINISHED PREVIEW', 201, 496);

    // 우측 키트 체크리스트
    const bx = 380, bw2 = W - 422;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.roundRect(bx, 118, bw2, 396, 14); ctx.fill();
    ctx.fillStyle = '#18181B'; ctx.font = '900 15px "Pretendard", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('DIY 키트 기본 구성품', bx + 22, 154);

    const usedFilmIds = new Set([
      ...(doc.cells || []).map((c) => c.filmId),
      ...customShapes.map((sh) => sh.filmId).filter(Boolean)
    ]);
    const uniqueFilms = Array.from(usedFilmIds).map((fid) => filmsMap[fid]).filter(Boolean);
    const kitItems = [
      `01. 투명 아크릴 패널 ${panelCount}장 (${realW}×${realH}mm)`,
      `02. 번호 매김 A4 실측 도안지 + 설명서`,
      `03. 글라스 컬러 시트지 ${Math.max(1, uniqueFilms.length)}색 세트`,
      `04. ${doc.defaultLeadMm || 3}mm 납선 총 ${leadAnalytics?.totalWithMarginCm || 0}cm (+15% 여유)`,
      `05. 전용 부자재 (${doc.hardware || '고리/체인'})`,
      `06. 시공 도구 (헤라 · 본폴더 · 면봉)`
    ];
    ctx.font = '600 12.5px "Pretendard", sans-serif';
    kitItems.forEach((line, i) => {
      ctx.fillStyle = '#27272A';
      ctx.fillText(line, bx + 22, 196 + i * 36);
      if (i < kitItems.length - 1) {
        ctx.strokeStyle = '#F1F5F9'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(bx + 22, 208 + i * 36); ctx.lineTo(bx + bw2 - 22, 208 + i * 36); ctx.stroke();
      }
    });

    // 하단 시트지 내역
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.roundRect(42, 534, W - 84, 214, 14); ctx.fill();
    ctx.fillStyle = '#0F766E'; ctx.font = '900 14px "Pretendard", sans-serif';
    ctx.fillText(`포함된 글라스 시트지 내역 (${uniqueFilms.length}색)`, 64, 568);

    uniqueFilms.slice(0, 8).forEach((fm, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const sx2 = 64 + col * 154;
      const sy2 = 590 + row * 68;
      ctx.fillStyle = fm.color;
      ctx.beginPath(); ctx.roundRect(sx2, sy2, 40, 40, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.18)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.font = '800 12px "Pretendard", sans-serif';
      ctx.fillText(fm.name.slice(0, 7), sx2 + 48, sy2 + 17);
      ctx.fillStyle = '#64748B'; ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.fillText(fm.code, sx2 + 48, sy2 + 34);
    });

    ctx.fillStyle = '#475569'; ctx.font = '700 12.5px "Pretendard", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(promoSubline, W / 2, H - 36);
  }

  ctx.restore();
}

// =====================================================================
// [3] 에디토리얼급 슈링클스 A4 4-up DIY 키트 도안지
// =====================================================================
export function renderShrinklesDiyKitSheetHtml({ title, itemSpec, activeSheet, physics, contourD, strokesXml, textsXml, holesXml, holeMode, activeMedia, uvResinOn, printUpCount = 4, printableBrightBoost = false, refinedUrl = '', mirrorForRoughSide = false, watermarkHtml = '' }) {
  const preCm = (physics.rawW / 10).toFixed(1);
  const postCm = (physics.targetW / 10).toFixed(1);
  const count = Math.max(1, Math.min(6, Number(printUpCount) || 4));
  const cols = count === 1 ? '1fr' : '1fr 1fr';
  const maxBoxMm = count === 1 ? 155 : count === 2 ? 110 : count === 6 ? 66 : 82;
  const brightCss = `${printableBrightBoost ? 'filter:brightness(1.35) contrast(0.92);' : ''}${mirrorForRoughSide ? 'transform:scaleX(-1);' : ''}`;
  const contourEl = contourD ? `<path d="${contourD}" fill="#FFFFFF" stroke="#1F1D1B" stroke-width="2.4" stroke-dasharray="5 3" />` : '<rect x="10" y="10" width="220" height="220" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2" />';
  const refinedEl = refinedUrl ? `<image href="${refinedUrl}" x="36" y="36" width="168" height="168" preserveAspectRatio="xMidYMid meet" />` : '';
  const cardSvg = `<svg viewBox="0 0 240 240" style="width:${Math.min(maxBoxMm, physics.rawW)}mm;height:${Math.min(maxBoxMm, physics.rawH)}mm;display:block;${brightCss}">
    ${contourEl}
    ${strokesXml}${refinedEl}${textsXml}${holesXml}
  </svg>`;
  const miniAfterSvg = `<svg viewBox="0 0 240 240" style="width:26mm;height:26mm;display:block;">
    <path d="${contourD}" fill="${activeSheet.bgHex || '#F8FAFC'}" stroke="#6E4E65" stroke-width="3.2" />
    ${strokesXml}${textsXml}${holesXml}
  </svg>`;

  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${title} — 슈링클스 DIY 키트 도안 (A4)</title>
  <style>
    @page{size:A4;margin:8mm;}
    body{font-family:'Pretendard','Malgun Gothic',sans-serif;margin:0;color:#1F1D1B;background:#fff;}
    .page{width:194mm;min-height:278mm;margin:0 auto;padding:7mm;box-sizing:border-box;border:1px solid #e2d9e0;background-image:linear-gradient(#f1ecf0 1px,transparent 1px),linear-gradient(90deg,#f1ecf0 1px,transparent 1px);background-size:6mm 6mm;}
    .title{text-align:center;font-size:21px;font-weight:900;margin:0 0 2mm;}
    .sub{text-align:center;font-size:12px;font-weight:700;color:#6E4E65;margin-bottom:6mm;}
    .grid4{display:grid;grid-template-columns:${cols};gap:5mm;justify-items:center;margin-bottom:6mm;}
    .slot{display:flex;flex-direction:column;align-items:center;gap:1.5mm;}
    .badge{background:#1F1D1B;color:#fff;font-size:10px;font-weight:900;width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-right:4px;}
    .dim{font-size:10px;font-weight:800;font-family:monospace;color:#334155;}
    .notice{background:rgba(255,255,255,0.94);border:1px solid #6E4E65;border-radius:10px;padding:3.5mm 5mm;text-align:center;font-size:11px;font-weight:800;line-height:1.6;margin-bottom:5mm;}
    .compare{display:flex;align-items:center;justify-content:center;gap:10mm;background:rgba(255,255,255,0.94);border:1px dashed #cbd5e1;border-radius:12px;padding:4mm;}
    .cbox{display:flex;flex-direction:column;align-items:center;gap:1.5mm;font-size:10.5px;font-weight:800;}
    .arrow{font-size:22px;font-weight:900;color:#6E4E65;}
    .foot{margin-top:4mm;font-size:9.5px;color:#555;display:flex;justify-content:space-between;border-top:1px solid #d6d3d1;padding-top:2.5mm;}
    @media print{.no-print{display:none;}}
  </style></head><body>
  <div class="no-print" style="padding:10px 16px;background:#f8f5f7;border-bottom:1px solid #e2d9e0;display:flex;justify-content:space-between;align-items:center;">
    <span style="font-size:12px;font-weight:800;">인쇄 시 반드시 [배율 100% / 실제 크기]로 출력하세요! (슈링클스 DIY 키트 A4 도안지)</span>
    <button onclick="window.print()" style="padding:7px 14px;font-weight:800;cursor:pointer;">A4 1:1 실측 PDF / 인쇄</button>
  </div>
  ${watermarkHtml}<div class="page">
    <div class="title">${title}</div>
    <div class="sub">(A4 용지 규격 · 210×297mm · ${itemSpec.name} ${count}-up 세트${printableBrightBoost ? ' · 프린터블 밝기 +35% 보정 적용' : ''})</div>
    <div class="grid4">
      ${Array.from({ length: count }, (_, i) => i + 1).map((n) => `<div class="slot">${cardSvg}<div class="dim"><span class="badge">${n}</span>← 원판 ${preCm}cm (${physics.rawW}×${physics.rawH}mm) →</div></div>`).join('')}
    </div>
    <div class="notice">
      * 수축 전 크기: 약 ${preCm}cm (${physics.rawW}×${physics.rawH}mm), * 오븐 가열 후 약 ${postCm}cm (${physics.targetW}×${physics.targetH}mm · 두께 ${physics.postThick}mm)로 수축됩니다!<br/>
      (${activeMedia.name} 또는 색연필 채색 → 가위 재단 → ${holeMode !== 'none' ? `Ø${physics.effPunch}mm 펀치 타공 → ` : ''}오븐 ${activeSheet.bakeTempC}°C 가열 후 아크릴판 10초 압착${uvResinOn ? ` · UV레진 ${physics.uvResinG}g 마감` : ''})
    </div>
    <div class="compare">
      <div class="cbox">${cardSvg.replace(/width:[^;]+;height:[^;]+;/, 'width:40mm;height:40mm;')}<span>‘수축 전 (Before Heat · ${preCm}cm)’</span></div>
      <div class="arrow">→</div>
      <div class="cbox">${miniAfterSvg}<span>‘수축 후 (After Heat · ${postCm}cm)’</span></div>
    </div>
    <div class="foot">
      <span>용지: ${activeSheet.name} (X:${activeSheet.shrinkX}% / Y:${activeSheet.shrinkY}%)</span>
      <span>@blossom_topper_ · 블라썸 공방 DIY 키트</span>
    </div>
  </div></body></html>`;
}
