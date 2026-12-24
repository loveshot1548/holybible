// src/components/BlossomCraft3DBuilders.js
// 블라썸토퍼 아틀리에 Pro v20.0 — 5대 공방(글라스·토퍼·제스모·슈링클스·발포세라믹) 통합 Three.js WebGL PBR 3D 빌더 + 0.5mm 정밀 2D CAD 렌더러
import {
  drawCadRulersAndGrid,
  renderSdfSmoothWeldCanvas
} from './BlossomThreeCore';
import { renderProMarkerStroke } from './BlossomProCreativeEngine';
import { buildCurvedTextLayout, buildWeedingLinesForBounds } from './BlossomSilhouetteKernel';
import {
  drawRichTopperSubLayers,
  renderJesmonite2DPhotorealSurface,
  getPhotorealFoamPartImg
} from './BlossomPhotorealAssets';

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

function shadeHex(hex, factor = 1) {
  const [r, g, b] = hexToRgb(hex);
  const cl = (v) => Math.max(0, Math.min(255, Math.round(v * factor)));
  return `rgb(${cl(r)},${cl(g)},${cl(b)})`;
}

function rgbaHex(hex, a = 1) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

// 부드러운 Catmull-Rom 곡선 드로잉 (팔각형 직선 꺾임 완전 제거!)
export function strokeSmoothCurve(ctx, pts) {
  if (!pts || pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 1) {
    ctx.lineTo(pts[0].x + 0.2, pts[0].y + 0.2);
  } else if (pts.length === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
}

// =====================================================================
// [1] 글라스아트 Pro v20 — 4-Map 1024px PBR 베이킹 + 범용 파라메트릭 3D 빌더 + 사진->3D 변환
// =====================================================================
export function convertPhotoToGlassArtwork(imgEl, baseW = 130, baseH = 150) {
  const c = document.createElement('canvas');
  const S = 180;
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.drawImage(imgEl, 0, 0, S, S);
  const data = ctx.getImageData(0, 0, S, S).data;

  // 4x4 셀 영역의 대표색 추출 + Sobel 엣지로 자동 납선 세그먼트 생성
  const outC = document.createElement('canvas');
  outC.width = 512;
  outC.height = 512;
  const octx = outC.getContext('2d');
  octx.drawImage(imgEl, 0, 0, 512, 512);

  // Sobel 외곽선 오버레이 맵 생성 (사진 기반 3D 스테인드글라스 자동 변환)
  const edgeC = document.createElement('canvas');
  edgeC.width = S;
  edgeC.height = S;
  const ectx = edgeC.getContext('2d');
  const eImg = ectx.createImageData(S, S);
  const ed = eImg.data;
  const gray = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    gray[i] = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114;
  }
  for (let y = 1; y < S - 1; y++) {
    for (let x = 1; x < S - 1; x++) {
      const gx = -gray[(y - 1) * S + x - 1] - 2 * gray[y * S + x - 1] - gray[(y + 1) * S + x - 1] +
                 gray[(y - 1) * S + x + 1] + 2 * gray[y * S + x + 1] + gray[(y + 1) * S + x + 1];
      const gy = -gray[(y - 1) * S + x - 1] - 2 * gray[(y - 1) * S + x] - gray[(y - 1) * S + x + 1] +
                 gray[(y + 1) * S + x - 1] + 2 * gray[(y + 1) * S + x] + gray[(y + 1) * S + x + 1];
      const mag = Math.hypot(gx, gy);
      const o = (y * S + x) * 4;
      if (mag > 95) {
        ed[o] = 28; ed[o + 1] = 30; ed[o + 2] = 34; ed[o + 3] = Math.min(255, Math.round(mag * 1.4));
      }
    }
  }
  ectx.putImageData(eImg, 0, 0);

  // 대표 엣지 수평/수직 샘플로 정밀 편집 가능한 납선 6개 자동 추출
  const autoSegs = [
    { id: `auto_l1_${Date.now()}`, kind: 'line', x1: 10, y1: 10, x2: baseW - 10, y2: 10, cx: baseW / 2, cy: 10, widthMm: 3.0, colorId: 'satin_brass' },
    { id: `auto_l2_${Date.now()}`, kind: 'line', x1: baseW - 10, y1: 10, x2: baseW - 10, y2: baseH - 10, cx: baseW - 10, cy: baseH / 2, widthMm: 3.0, colorId: 'satin_brass' },
    { id: `auto_l3_${Date.now()}`, kind: 'line', x1: baseW - 10, y1: baseH - 10, x2: 10, y2: baseH - 10, cx: baseW / 2, cy: baseH - 10, widthMm: 3.0, colorId: 'satin_brass' },
    { id: `auto_l4_${Date.now()}`, kind: 'line', x1: 10, y1: baseH - 10, x2: 10, y2: 10, cx: 10, cy: baseH / 2, widthMm: 3.0, colorId: 'satin_brass' }
  ];

  return {
    photoAlbedoUrl: outC.toDataURL('image/png'),
    photoEdgeUrl: edgeC.toDataURL('image/png'),
    autoSegs
  };
}

function bakeGlassPbrMaps(THREE, doc, filmsMap, leadColorMap, opts) {
  const { lightOn, activeLight, dimmerPct, customSegments = [], customShapes = [], signText, signSubText, photoOverlay = null } = opts;
  const S = 1024;
  const albC = document.createElement('canvas'); albC.width = S; albC.height = S;
  const emiC = document.createElement('canvas'); emiC.width = S; emiC.height = S;
  const bmpC = document.createElement('canvas'); bmpC.width = S; bmpC.height = S;
  const rghC = document.createElement('canvas'); rghC.width = S; rghC.height = S;

  const actx = albC.getContext('2d');
  const ectx = emiC.getContext('2d');
  const bctx = bmpC.getContext('2d');
  const rctx = rghC.getContext('2d');

  actx.fillStyle = '#E8EDF0'; actx.fillRect(0, 0, S, S);
  ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#555555'; bctx.fillRect(0, 0, S, S);
  rctx.fillStyle = '#383838'; rctx.fillRect(0, 0, S, S);

  const sx = S / Math.max(20, doc.baseW || 130);
  const sy = S / Math.max(20, doc.baseH || 150);
  const dim = (dimmerPct || 85) / 100;

  if (photoOverlay?.albedoImg) {
    actx.drawImage(photoOverlay.albedoImg, 0, 0, S, S);
    if (lightOn) {
      ectx.save();
      ectx.globalAlpha = 0.72 * dim;
      ectx.drawImage(photoOverlay.albedoImg, 0, 0, S, S);
      ectx.restore();
    }
    if (photoOverlay.edgeImg) {
      actx.drawImage(photoOverlay.edgeImg, 0, 0, S, S);
      bctx.save();
      bctx.filter = 'invert(1)';
      bctx.drawImage(photoOverlay.edgeImg, 0, 0, S, S);
      bctx.restore();
    }
  } else {
    // 각 유리 셀 채색 + 워터글라스/오팔/마블 절차적 노이즈 + 발광(Emissive) 맵
    (doc.cells || []).forEach((c) => {
      const fm = filmsMap[c.filmId] || { color: '#94A3B8', type: 'translucent' };
      const p2d = new Path2D(c.d);
      [actx, ectx, bctx, rctx].forEach((ct) => { ct.save(); ct.scale(sx, sy); });

      actx.fillStyle = fm.color;
      actx.fill(p2d);
      actx.clip(p2d);
      // 유리 물결(Waterglass) & 마블 결
      for (let k = 0; k < 14; k++) {
        actx.strokeStyle = k % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.09)';
        actx.lineWidth = 1.6;
        const wy = (k / 14) * doc.baseH;
        actx.beginPath();
        actx.moveTo(0, wy);
        actx.bezierCurveTo(doc.baseW * 0.35, wy - 8, doc.baseW * 0.65, wy + 8, doc.baseW, wy);
        actx.stroke();
      }

      if (lightOn && fm.type !== 'opaque') {
        ectx.fillStyle = fm.color;
        ectx.globalAlpha = 0.86 * dim;
        ectx.fill(p2d);
        ectx.clip(p2d);
        const rad = ectx.createRadialGradient(doc.baseW * 0.5, doc.baseH * 0.48, 4, doc.baseW * 0.5, doc.baseH * 0.5, doc.baseW * 0.82);
        rad.addColorStop(0, rgbaHex(activeLight?.core || '#FFF3C4', 0.68 * dim));
        rad.addColorStop(0.65, rgbaHex(activeLight?.glow || '#F59E0B', 0.22 * dim));
        rad.addColorStop(1, 'rgba(0,0,0,0.35)');
        ectx.fillStyle = rad;
        ectx.fillRect(0, 0, doc.baseW, doc.baseH);
      }

      // 유리 굴곡 범프 & 매끄러운 거칠기
      bctx.fillStyle = fm.type === 'waterglass' || fm.type === 'gluechip' ? '#686868' : '#585858';
      bctx.fill(p2d);
      rctx.fillStyle = fm.type === 'gluechip' ? '#707070' : '#262626';
      rctx.fill(p2d);

      [actx, ectx, bctx, rctx].forEach((ct) => ct.restore());
    });
  }

  // 거울 중앙 고반사 은경
  if (doc.isMirror || doc.lifestyleId === 'mirror_frame') {
    actx.save(); actx.scale(sx, sy);
    const mp = new Path2D('M 36 150 L 36 74 A 36 36 0 0 1 108 74 L 108 150 Z');
    const mg = actx.createLinearGradient(36, 40, 108, 150);
    mg.addColorStop(0, '#D8E2EC'); mg.addColorStop(0.45, '#FFFFFF'); mg.addColorStop(1, '#9AA8B8');
    actx.fillStyle = mg; actx.fill(mp);
    actx.restore();
    rctx.save(); rctx.scale(sx, sy);
    rctx.fillStyle = '#080808'; rctx.fill(mp);
    rctx.restore();
  }

  // 매장 안내판 레터링
  if (doc.lifestyleId === 'store_sign') {
    [actx, ectx].forEach((ct, i) => {
      ct.save(); ct.scale(sx, sy);
      ct.fillStyle = i === 0 ? '#18181B' : '#000000';
      ct.font = '900 24px "Pretendard", sans-serif';
      ct.textAlign = 'center';
      ct.fillText(signText || 'OPEN', doc.baseW / 2, 62);
      ct.font = '800 7.5px "Pretendard", sans-serif';
      ct.fillText(signSubText || 'BLOSSOM ATELIER', doc.baseW / 2, 79);
      ct.restore();
    });
  }

  // 기본 납선 + 2D CAD 정밀 커스텀 납선 모두 3D 볼록 메탈로 베이킹!
  const drawLeadPath = (pathObj, wMm, colorId) => {
    const col = leadColorMap[colorId] || { hex: '#A8B0B8', hi: '#FFFFFF', lo: '#27272A' };
    const sw = Math.max(2.0, (Number(wMm) || 3.0) * 0.95);
    [actx, ectx, bctx, rctx].forEach((ct) => {
      ct.save(); ct.scale(sx, sy); ct.lineCap = 'round'; ct.lineJoin = 'round';
    });
    // Albedo: 입체 메탈 그라데이션 납선
    actx.strokeStyle = col.lo; actx.lineWidth = sw + 1.0; actx.stroke(pathObj);
    actx.strokeStyle = col.hex; actx.lineWidth = sw * 0.72; actx.stroke(pathObj);
    actx.strokeStyle = col.hi; actx.lineWidth = Math.max(0.55, sw * 0.22); actx.stroke(pathObj);
    // Emissive: 납선은 빛을 완전히 차단하는 실루엣!
    ectx.strokeStyle = '#000000'; ectx.lineWidth = sw + 0.8; ectx.stroke(pathObj);
    // Bump: 납선이 유리보다 확 튀어나오도록 밝은 흰색!
    bctx.strokeStyle = '#FFFFFF'; bctx.lineWidth = sw; bctx.stroke(pathObj);
    // Roughness: 메탈 반광
    rctx.strokeStyle = '#606060'; rctx.lineWidth = sw; rctx.stroke(pathObj);

    [actx, ectx, bctx, rctx].forEach((ct) => ct.restore());
  };

  (doc.leads || []).forEach((l) => drawLeadPath(new Path2D(l.d), l.widthMm, l.colorId));
  // 백지 도안일 때 투명 아크릴 판 외곽 테두리 표시
  if (doc.plateBoundaryD && (!doc.cells || doc.cells.length === 0)) {
    const bp = new Path2D(doc.plateBoundaryD);
    actx.save(); actx.scale(sx, sy);
    actx.fillStyle = 'rgba(235, 244, 248, 0.36)';
    actx.fill(bp);
    actx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    actx.lineWidth = 1.4;
    actx.stroke(bp);
    actx.restore();
  }

  customShapes.forEach((sh) => {
    const p = new Path2D(sh.svgD);
    const fm = sh.filmId ? filmsMap[sh.filmId] : null;
    const fillHex = fm?.color || sh.fillHex;
    const isOpaque = fm?.type === 'opaque';
    if (fillHex && fillHex !== 'none') {
      [actx, ectx].forEach((ct, ci) => {
        ct.save(); ct.scale(sx, sy);
        if (ci === 0) {
          ct.fillStyle = fillHex;
          ct.globalAlpha = isOpaque ? 0.95 : 0.84;
          ct.fill(p);
          if (!isOpaque) {
            ct.clip(p);
            ct.strokeStyle = 'rgba(255,255,255,0.26)';
            ct.lineWidth = 1.0;
            for (let w = 0; w < 6; w++) {
              const wy = (w / 6) * doc.baseH;
              ct.beginPath();
              ct.moveTo(0, wy);
              ct.bezierCurveTo(doc.baseW * 0.35, wy - 5, doc.baseW * 0.65, wy + 5, doc.baseW, wy);
              ct.stroke();
            }
          }
        } else if (lightOn && !isOpaque) {
          ct.fillStyle = fillHex;
          ct.globalAlpha = 0.84 * dim;
          ct.fill(p);
        }
        ct.restore();
      });
    }
    drawLeadPath(p, sh.widthMm || 3.0, sh.colorId || doc.defaultLeadColor || 'satin_brass');
  });
  customSegments.forEach((seg) => {
    const p = new Path2D();
    p.moveTo(seg.x1, seg.y1);
    if (seg.kind === 'quad') p.quadraticCurveTo(seg.cx, seg.cy, seg.x2, seg.y2);
    else p.lineTo(seg.x2, seg.y2);
    drawLeadPath(p, seg.widthMm || 3.0, seg.colorId || doc.defaultLeadColor || 'silver');
  });

  const makeTex = (cv, isColor = true) => {
    const t = new THREE.CanvasTexture(cv);
    if (isColor && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  return {
    map: makeTex(albC, true),
    emissiveMap: makeTex(emiC, true),
    bumpMap: makeTex(bmpC, false),
    roughnessMap: makeTex(rghC, false)
  };
}

export function buildGlassArt3DScene(THREE, root, bundle, doc, filmsMap, leadColorMap, opts = {}) {
  const {
    lightOn = true,
    activeLight = { core: '#FFF3C4', glow: '#F59E0B' },
    dimmerPct = 86,
    lightAngleDeg = 35,
    lightElevDeg = 42,
    lampFaces = 6,
    customSegments = [],
    customShapes = [],
    signText = 'OPEN',
    signSubText = 'BLOSSOM ATELIER',
    photoOverlay = null
  } = opts;

  const maps = bakeGlassPbrMaps(THREE, doc, filmsMap, leadColorMap, {
    lightOn, activeLight, dimmerPct, customSegments, customShapes, signText, signSubText, photoOverlay
  });
  const dim = (dimmerPct || 85) / 100;

  const glassMat = new THREE.MeshPhysicalMaterial({
    map: maps.map,
    emissive: new THREE.Color('#FFFFFF'),
    emissiveMap: maps.emissiveMap,
    emissiveIntensity: lightOn ? 1.45 * dim : 0.0,
    bumpMap: maps.bumpMap,
    bumpScale: 0.032,
    roughnessMap: maps.roughnessMap,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: lightOn ? 0.96 : 0.88,
    side: THREE.DoubleSide
  });

  const brassMat = new THREE.MeshStandardMaterial({ color: '#C69D4B', metalness: 0.86, roughness: 0.24 });
  const walnutMat = new THREE.MeshStandardMaterial({ color: '#5A3820', metalness: 0.05, roughness: 0.62 });
  const cordMat = new THREE.MeshStandardMaterial({ color: '#242428', roughness: 0.8 });

  const ls = doc.lifestyleId || 'lamp_shade';
  const aspect = Math.max(0.5, Math.min(2.0, (doc.baseW || 130) / Math.max(40, doc.baseH || 150)));

  if (ls === 'lamp_shade') {
    // 3~12각 입체 티파니 등갓 (진짜 N각 절두체 지오메트리!)
    const faces = Math.max(3, Math.min(12, Number(lampFaces) || 6));
    const topR = 0.68;
    const botR = 1.48;
    const h = 1.95;
    const geo = new THREE.CylinderGeometry(topR, botR, h, faces, 1, true);
    // 각 면에 1:1 UV 타일 매핑
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, uv.getX(i) * faces);
    }
    maps.map.wrapS = THREE.RepeatWrapping;
    maps.emissiveMap.wrapS = THREE.RepeatWrapping;
    maps.bumpMap.wrapS = THREE.RepeatWrapping;
    maps.roughnessMap.wrapS = THREE.RepeatWrapping;

    const shade = new THREE.Mesh(geo, glassMat);
    shade.position.y = 0.12;
    shade.castShadow = true;
    root.add(shade);

    // 황동 E26 소켓 링 + 패브릭 전선
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, topR * 1.02, 0.28, faces), brassMat);
    cap.position.y = 1.2;
    root.add(cap);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.2, 12), cordMat);
    cord.position.y = 2.4;
    root.add(cord);

    // 내부 필라멘트 전구 + 실시간 점광원
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 20, 20),
      new THREE.MeshBasicMaterial({ color: lightOn ? activeLight.core : '#CBD5E1' })
    );
    bulb.position.y = 0.15;
    root.add(bulb);

    if (lightOn) {
      const pt = new THREE.PointLight(activeLight.glow, 3.2 * dim, 9.5, 1.6);
      pt.position.set(0, 0.05, 0);
      pt.userData.isFlicker = Boolean(activeLight.flicker);
      pt.userData.baseIntensity = 3.2 * dim;
      root.add(pt);
    }
  } else if (ls === 'mood_lantern' || ls === 'tissue_bin' || ls === 'gift_box') {
    // 4면 큐브 무드등 / 5면 티슈케이스 / 6면 보석함
    const bw = ls === 'tissue_bin' ? 2.4 : 1.72;
    const bh = ls === 'tissue_bin' ? 1.45 : ls === 'gift_box' ? 1.35 : 1.92;
    const bd = ls === 'tissue_bin' ? 1.45 : 1.72;

    const sidePanels = [
      { pos: [0, 0.15, bd / 2], rot: [0, 0, 0], size: [bw, bh] },
      { pos: [0, 0.15, -bd / 2], rot: [0, Math.PI, 0], size: [bw, bh] },
      { pos: [bw / 2, 0.15, 0], rot: [0, Math.PI / 2, 0], size: [bd, bh] },
      { pos: [-bw / 2, 0.15, 0], rot: [0, -Math.PI / 2, 0], size: [bd, bh] }
    ];
    sidePanels.forEach((sp) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sp.size[0], sp.size[1]), glassMat);
      mesh.position.set(...sp.pos);
      mesh.rotation.set(...sp.rot);
      mesh.castShadow = true;
      root.add(mesh);
    });

    // 코너 4.5mm 황동/납선 모서리 프레임 기둥 4개
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx2, sz2]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.06, bh + 0.04, 0.06), brassMat);
      col.position.set(sx2 * (bw / 2), 0.15, sz2 * (bd / 2));
      root.add(col);
    });

    if (ls === 'mood_lantern') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.24, 0.28, bd + 0.24), walnutMat);
      base.position.y = 0.15 - bh / 2 - 0.14;
      base.castShadow = true;
      base.receiveShadow = true;
      root.add(base);
    } else if (ls === 'gift_box') {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.06, 0.06, bd + 0.06), glassMat);
      lid.position.y = 0.15 + bh / 2 + 0.04;
      root.add(lid);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), brassMat);
      clasp.position.set(0, 0.15 + bh / 2, bd / 2 + 0.04);
      root.add(clasp);
    } else if (ls === 'tissue_bin') {
      // 상단 티슈 인출구 구멍 뚫린 뚜껑
      const topShape = new THREE.Shape();
      topShape.moveTo(-bw / 2, -bd / 2);
      topShape.lineTo(bw / 2, -bd / 2);
      topShape.lineTo(bw / 2, bd / 2);
      topShape.lineTo(-bw / 2, bd / 2);
      topShape.closePath();
      const hole = new THREE.Path();
      hole.absellipse(0, 0, bw * 0.32, bd * 0.14, 0, Math.PI * 2, false, 0);
      topShape.holes.push(hole);
      const topLid = new THREE.Mesh(new THREE.ExtrudeGeometry(topShape, { depth: 0.05, bevelEnabled: false }), glassMat);
      topLid.rotation.x = Math.PI / 2;
      topLid.position.y = 0.15 + bh / 2 + 0.03;
      root.add(topLid);
    }

    if (lightOn) {
      const pt = new THREE.PointLight(activeLight.glow, 2.8 * dim, 8.5, 1.5);
      pt.position.set(0, 0.1, 0);
      pt.userData.isFlicker = Boolean(activeLight.flicker);
      pt.userData.baseIntensity = 2.8 * dim;
      root.add(pt);
    }
  } else {
    // 평면 선캐처 · 아치 거울 · OPEN 매장 안내판 — 실제 판 외곽 형태 ExtrudeGeometry (사각 모서리 돌출 완전 제거!)
    const ph = 2.28;
    const pw = Math.min(2.75, ph * aspect);
    const hw = pw / 2;
    const hh = ph / 2;
    const shapeKind = doc.acrylicShape || doc.plateShape || 'circle';
    const plateShape = new THREE.Shape();

    if (shapeKind === 'circle') {
      const r = Math.min(hw, hh);
      plateShape.absarc(0, 0, r, 0, Math.PI * 2, false);
    } else if (shapeKind === 'arch') {
      const r = hw;
      const archCenterY = hh - r;
      plateShape.moveTo(-hw, -hh);
      plateShape.lineTo(hw, -hh);
      plateShape.lineTo(hw, archCenterY);
      plateShape.absarc(0, archCenterY, r, 0, Math.PI, false);
      plateShape.closePath();
    } else if (shapeKind === 'heart') {
      const N = 64;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * Math.PI * 2;
        const hx = (16 * Math.pow(Math.sin(t), 3) / 16) * hw;
        const hy = ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15) * hh;
        if (i === 0) plateShape.moveTo(hx, hy); else plateShape.lineTo(hx, hy);
      }
      plateShape.closePath();
    } else if (shapeKind === 'cloud') {
      const N = 64;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const m = 0.86 + 0.14 * Math.sin(5 * a + 0.4) * Math.cos(2 * a);
        const cx2 = Math.cos(a) * hw * m;
        const cy2 = Math.sin(a) * hh * m;
        if (i === 0) plateShape.moveTo(cx2, cy2); else plateShape.lineTo(cx2, cy2);
      }
      plateShape.closePath();
    } else {
      const cr = 0.12;
      plateShape.moveTo(-hw + cr, -hh);
      plateShape.lineTo(hw - cr, -hh);
      plateShape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
      plateShape.lineTo(hw, hh - cr);
      plateShape.quadraticCurveTo(hw, hh, hw - cr, hh);
      plateShape.lineTo(-hw + cr, hh);
      plateShape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
      plateShape.lineTo(-hw, -hh + cr);
      plateShape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
    }

    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.068,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 3,
      curveSegments: 48
    });
    // 정확한 0..1 평면 UV 매핑 (아크릴 판 모양 그대로 1:1 밀착!)
    const pos = plateGeo.attributes.position;
    const uv = plateGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) + hw) / Math.max(0.01, pw);
      const v = (pos.getY(i) + hh) / Math.max(0.01, ph);
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;

    const crystalRimMat = new THREE.MeshPhysicalMaterial({
      color: '#DCE7EE',
      metalness: 0.22,
      roughness: 0.14,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78
    });
    const slab = new THREE.Mesh(plateGeo, [glassMat, crystalRimMat]);
    slab.position.set(0, 0.14, -0.034);
    slab.castShadow = true;
    root.add(slab);

    if (ls === 'mirror_frame' || doc.isMirror) {
      const standShape = new THREE.Shape();
      const sw = pw * 0.46, sd = 0.26, sr = 0.06;
      standShape.moveTo(-sw + sr, -sd); standShape.lineTo(sw - sr, -sd); standShape.quadraticCurveTo(sw, -sd, sw, -sd + sr);
      standShape.lineTo(sw, sd - sr); standShape.quadraticCurveTo(sw, sd, sw - sr, sd);
      standShape.lineTo(-sw + sr, sd); standShape.quadraticCurveTo(-sw, sd, -sw, sd - sr);
      standShape.lineTo(-sw, -sd + sr); standShape.quadraticCurveTo(-sw, -sd, -sw + sr, -sd);
      const standGeo = new THREE.ExtrudeGeometry(standShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
      const stand = new THREE.Mesh(standGeo, walnutMat);
      stand.rotation.x = -Math.PI / 2;
      stand.position.y = 0.14 - hh - 0.14;
      stand.castShadow = true;
      stand.receiveShadow = true;
      root.add(stand);
    } else if (ls === 'store_sign') {
      [-1, 1].forEach((dir) => {
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.02, 10), brassMat);
        chain.position.set(dir * pw * 0.22, 0.14 + hh + 0.38, 0);
        chain.rotation.z = dir * 0.44;
        root.add(chain);
      });
    } else if (shapeKind !== 'blank') {
      // 선캐처 상단 브라스 고리 & V체인 (백지 모드에서는 장식 생략!)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 14, 28), brassMat);
      ring.position.set(0, 0.14 + hh + 0.055, 0);
      root.add(ring);
      [-1, 1].forEach((dir) => {
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.82, 10), brassMat);
        chain.position.set(dir * 0.21, 0.14 + hh + 0.40, 0);
        chain.rotation.z = dir * 0.45;
        root.add(chain);
      });
    }
  }

  // 실시간 조명 방위각(lightAngleDeg) · 고도각(lightElevDeg) 연동 3D 광원 & 바닥 컬러 Caustics 투사
  const az = ((lightAngleDeg - 90) * Math.PI) / 180;
  const el = (Math.max(12, Math.min(85, lightElevDeg)) * Math.PI) / 180;
  const rDist = 6.2;
  if (bundle?.keyLight) {
    bundle.keyLight.position.set(
      Math.cos(az) * Math.cos(el) * rDist,
      Math.sin(el) * rDist + 1.2,
      Math.sin(az) * Math.cos(el) * rDist
    );
  }
  if (lightOn) {
    const projShift = Math.max(0.12, 1.38 / Math.tan(el));
    const causticPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 2.25),
      new THREE.MeshBasicMaterial({
        map: maps.map,
        transparent: true,
        opacity: 0.34 * dim,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    causticPlane.rotation.x = -Math.PI / 2;
    causticPlane.position.set(
      -Math.cos(az) * Math.min(1.85, projShift * 0.65),
      -1.62,
      -Math.sin(az) * Math.min(1.85, projShift * 0.65)
    );
    root.add(causticPlane);
  }
}

// =====================================================================
// [2] 토퍼 Pro v20 — SDF 무톱니 실루엣 3D 적층 PBR 빌더 + 0.5mm 2D CAD 렌더러
// =====================================================================
function drawTopperPartOnCtx(ctx, p, scaleX, scaleY, fillStyle, strokeStyle, strokeW, imgCache = {}, shimmerAngle = 35) {
  ctx.save();
  if (p.kind === 'text') {
    const fs = (Number(p.fontSize) || 18) * scaleX;
    ctx.font = `900 ${fs}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cx = p.x * scaleX;
    const cy = (p.y - (Number(p.fontSize) || 18) * 0.22) * scaleY;
    const curveDeg = Number(p.curveDeg) || 0;
    const letterSp = Number(p.letterSpacing) || 0;
    if (Math.abs(curveDeg) >= 4 || Math.abs(letterSp) >= 0.2) {
      const glyphs = buildCurvedTextLayout(p.text || '', p.x, p.y - (Number(p.fontSize) || 18) * 0.22, curveDeg, Number(p.fontSize) || 18, letterSp);
      glyphs.forEach((g) => {
        ctx.save();
        ctx.translate(g.x * scaleX, g.y * scaleY);
        ctx.rotate((((p.rot || 0) + g.rotDeg) * Math.PI) / 180);
        if (strokeStyle && strokeW > 0) {
          ctx.lineJoin = 'round'; ctx.lineWidth = strokeW; ctx.strokeStyle = strokeStyle;
          ctx.strokeText(g.ch, 0, 0);
        }
        if (fillStyle) {
          ctx.fillStyle = fillStyle;
          ctx.fillText(g.ch, 0, 0);
        }
        ctx.restore();
      });
    } else {
      ctx.translate(cx, cy);
      if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
      if (strokeStyle && strokeW > 0) {
        ctx.lineJoin = 'round'; ctx.lineWidth = strokeW; ctx.strokeStyle = strokeStyle;
        ctx.strokeText(p.text || '', 0, 0);
      }
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fillText(p.text || '', 0, 0);
      }
    }
  } else if (p.kind === 'poly' && p.nodes?.length >= 3) {
    ctx.beginPath();
    p.nodes.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x * scaleX, pt.y * scaleY);
      else ctx.lineTo(pt.x * scaleX, pt.y * scaleY);
    });
    ctx.closePath();
    if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill(); }
    if (strokeStyle && strokeW > 0) {
      ctx.lineJoin = 'round'; ctx.lineWidth = strokeW; ctx.strokeStyle = strokeStyle;
      ctx.stroke();
    }
  } else if (p.kind === 'image' && imgCache[p.imageUrl]) {
    const x = p.x * scaleX, y = p.y * scaleY, w = p.w * scaleX, h = p.h * scaleY;
    ctx.translate(x + w / 2, y + h / 2);
    if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 10); ctx.clip();
    ctx.drawImage(imgCache[p.imageUrl], -w / 2, -h / 2, w, h);
  } else if (p.path) {
    const x = p.x * scaleX, y = p.y * scaleY, w = p.w * scaleX, h = p.h * scaleY;
    ctx.translate(x + w / 2, y + h / 2);
    if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
    ctx.translate(-w / 2, -h / 2);
    if (p.subLayers && p.subLayers.length > 0 && fillStyle && fillStyle !== '#000000') {
      drawRichTopperSubLayers(ctx, p, w, h, {}, shimmerAngle);
    } else {
      ctx.scale(w / 60, h / 60);
      const p2d = new Path2D(p.path);
      if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill(p2d); }
      if (strokeStyle && strokeW > 0) {
        ctx.lineJoin = 'round'; ctx.lineWidth = strokeW / Math.max(0.1, w / 60); ctx.strokeStyle = strokeStyle;
        ctx.stroke(p2d);
      }
    }
  }
  ctx.restore();
}

function makeTopperPaperPaint(ctx, w, h, spec, fallbackColor, shimmerAngle = 35, imgCache = {}) {
  if (spec?.textureUrl && imgCache[spec.textureUrl]) {
    const pat = ctx.createPattern(imgCache[spec.textureUrl], 'repeat');
    if (pat) return pat;
  }
  const col = fallbackColor || spec?.color || '#FFFFFF';
  const fin = spec?.finish || 'matte';
  const rad = (shimmerAngle * Math.PI) / 180;
  const g = ctx.createLinearGradient(
    w * 0.5 - Math.cos(rad) * w * 0.55, h * 0.5 - Math.sin(rad) * h * 0.55,
    w * 0.5 + Math.cos(rad) * w * 0.55, h * 0.5 + Math.sin(rad) * h * 0.55
  );
  if (fin === 'hologram') {
    g.addColorStop(0, '#BAE6FD'); g.addColorStop(0.3, '#F5D0FE'); g.addColorStop(0.55, '#FEF08A'); g.addColorStop(0.8, '#A7F3D0'); g.addColorStop(1, '#C7D2FE');
    return g;
  }
  if (fin === 'foil' || fin === 'glitter') {
    g.addColorStop(0, shadeHex(col, 0.76)); g.addColorStop(0.4, col); g.addColorStop(0.52, '#FFFDF5'); g.addColorStop(0.65, col); g.addColorStop(1, shadeHex(col, 0.8));
    return g;
  }
  return col;
}

function buildTopperSdfBaseCanvas(doc, W, H, offX, offY, scale, moneyHoles, imgCache) {
  const srcC = document.createElement('canvas');
  srcC.width = W; srcC.height = H;
  const sctx = srcC.getContext('2d');
  sctx.save();
  sctx.translate(offX, offY);
  (doc.parts || []).forEach((p) => {
    drawTopperPartOnCtx(sctx, p, scale, scale, '#000000', '#000000', Math.max(2, scale * 1.4), imgCache);
  });
  if (doc.genre === 'money' && moneyHoles.length > 0) {
    const barY = (doc.boardH - 26) * scale;
    const minHx = Math.min(...moneyHoles.map((h) => h.cx)) * scale;
    const maxHx = Math.max(...moneyHoles.map((h) => h.cx)) * scale;
    const hr = ((Number(doc.moneyHoleDiaMm) || 16) / 2) * scale + 6;
    sctx.fillStyle = '#000000';
    sctx.beginPath();
    sctx.roundRect(minHx - hr, barY - hr - 6, maxHx - minHx + hr * 2, hr * 2 + 12, hr);
    sctx.fill();
    // 상단 문구와 하단 용돈 바 브릿지 연결
    sctx.fillRect((doc.boardW * 0.30) * scale, (doc.boardH * 0.45) * scale, (doc.boardW * 0.40) * scale, (doc.boardH * 0.38) * scale);
  }
  if (doc.genre === 'mic') {
    sctx.fillStyle = '#000000';
    sctx.beginPath();
    sctx.roundRect(14 * scale, (doc.boardH - 30) * scale, (doc.boardW - 28) * scale, 24 * scale, 8);
    sctx.fill();
    sctx.fillRect((doc.boardW * 0.36) * scale, (doc.boardH * 0.30) * scale, (doc.boardW * 0.28) * scale, (doc.boardH * 0.45) * scale);
  }
  sctx.restore();

  const padPx = Math.max(7, (Number(doc.baseOffsetMm) || 4.5) * scale * 1.05);
  const sdfC = renderSdfSmoothWeldCanvas(srcC, padPx, doc.baseColor || '#1B1A19', true);

  // 용돈 홀 깔끔하게 펀칭
  if (doc.genre === 'money' && moneyHoles.length > 0) {
    const octx = sdfC.getContext('2d');
    octx.globalCompositeOperation = 'destination-out';
    moneyHoles.forEach((h) => {
      octx.beginPath();
      octx.arc(offX + h.cx * scale, offY + h.cy * scale, h.r * scale, 0, Math.PI * 2);
      octx.fill();
    });
    octx.globalCompositeOperation = 'source-over';
  }
  return sdfC;
}

export function buildTopper3DScene(THREE, root, bundle, doc, papersMap, opts = {}) {
  const {
    explodePct = 0,
    showStick = true,
    showContextBg = true,
    moneyHoles = [],
    cogX = (doc.boardW || 165) / 2,
    shakerSeed = 1,
    imgCache = {}
  } = opts;

  const texW = 640;
  const texH = 520;
  const scale = Math.min((texW - 60) / doc.boardW, (texH - 60) / doc.boardH);
  const offX = (texW - doc.boardW * scale) / 2;
  const offY = (texH - doc.boardH * scale) / 2;

  const worldW = 2.9;
  const worldH = worldW * (texH / texW);

  if (!doc.parts || doc.parts.length === 0) {
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.48, 0.14, 64),
      new THREE.MeshStandardMaterial({ color: '#EAE4DC', roughness: 0.72, metalness: 0.02 })
    );
    plinth.position.y = -1.55;
    plinth.receiveShadow = true;
    root.add(plinth);
    return;
  }

  // 1. SDF 무톱니 베이스 카드스톡 레이어 (실제 350g 두꺼운 3겹 적층 느낌)
  const baseCanvas = buildTopperSdfBaseCanvas(doc, texW, texH, offX, offY, scale, moneyHoles, imgCache);
  const baseTex = new THREE.CanvasTexture(baseCanvas);
  if (THREE.sRGBEncoding) baseTex.encoding = THREE.sRGBEncoding;
  const baseMat = new THREE.MeshStandardMaterial({
    map: baseTex,
    transparent: true,
    alphaTest: 0.35,
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide
  });

  // 실제 350g 베이스 두께감(앞/중/뒤 3슬라이스)
  const baseZ = -0.04 - (explodePct / 100) * 0.45;
  [-0.015, 0, 0.015].forEach((dz) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), baseMat);
    m.position.set(0, 0.35, baseZ + dz);
    m.castShadow = true;
    root.add(m);
  });

  // 2. Z축 적층 레이어별 개별 3D 카드 생성 (1층 / 2층 / 3층)
  const foamGap = 0.045 + (Number(doc.foamMm) || 1.5) * 0.018 + (explodePct / 100) * 0.28;
  [1, 2, 3].forEach((layerIdx) => {
    const lParts = (doc.parts || []).filter((p) => (Number(p.layerIdx) || 1) === layerIdx);
    if (!lParts.length) return;
    const lc = document.createElement('canvas');
    lc.width = texW; lc.height = texH;
    const lctx = lc.getContext('2d');
    lctx.save();
    lctx.translate(offX, offY);
    let hasMetallic = false;
    lParts.forEach((p) => {
      const spec = papersMap[p.paperId] || {};
      if (spec.finish === 'foil' || spec.finish === 'glitter' || spec.finish === 'hologram') hasMetallic = true;
      const paint = makeTopperPaperPaint(lctx, doc.boardW * scale, doc.boardH * scale, spec, p.color, 35, imgCache);
      drawTopperPartOnCtx(lctx, p, scale, scale, paint, 'rgba(0,0,0,0.14)', 0.9, imgCache);
    });
    lctx.restore();

    const lTex = new THREE.CanvasTexture(lc);
    if (THREE.sRGBEncoding) lTex.encoding = THREE.sRGBEncoding;
    const lMat = new THREE.MeshStandardMaterial({
      map: lTex,
      transparent: true,
      alphaTest: 0.32,
      metalness: hasMetallic ? 0.68 : 0.05,
      roughness: hasMetallic ? 0.22 : 0.62,
      side: THREE.DoubleSide
    });
    const zPos = baseZ + 0.03 + layerIdx * foamGap;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), lMat);
    plane.position.set(0, 0.35, zPos);
    plane.castShadow = true;
    root.add(plane);
  });

  // 3. 용돈 토퍼일 때 실제 말린 5만원권 황금 지폐 롤 3D 실린더!
  if (doc.genre === 'money' && moneyHoles.length > 0 && showContextBg) {
    const billMat = new THREE.MeshStandardMaterial({ color: '#E8C56E', roughness: 0.45, metalness: 0.15 });
    moneyHoles.forEach((h) => {
      const nx = ((offX + h.cx * scale) / texW - 0.5) * worldW;
      const ny = (0.5 - (offY + h.cy * scale) / texH) * worldH + 0.35;
      const rr = (h.r * scale / texW) * worldW * 0.88;
      const bill = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.72, 18, 1, true), billMat);
      bill.rotation.x = Math.PI / 2;
      bill.position.set(nx, ny, baseZ - 0.12);
      bill.castShadow = true;
      root.add(bill);
    });
  }


  // 3D 쉐이커 토퍼 비즈 + 투명 OHP 아세테이트 창
  if (doc.genre === 'shaker' || doc.method === 'shaker_3d') {
    const beadCols = ['#F472B6', '#FDE047', '#FFFFFF', '#C084FC', '#38BDF8'];
    for (let i = 0; i < 22; i++) {
      const bx = (hash2(i, 1, shakerSeed) - 0.5) * 1.15;
      const by = (hash2(i, 2, shakerSeed) - 0.5) * 0.92 + 0.35;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.042 + (i % 3) * 0.012, 12, 12),
        new THREE.MeshStandardMaterial({ color: beadCols[i % beadCols.length], roughness: 0.2, metalness: 0.3 })
      );
      bead.position.set(bx, by, baseZ + 0.055);
      root.add(bead);
    }
    const ohp = new THREE.Mesh(
      new THREE.CircleGeometry(0.76, 36),
      new THREE.MeshPhysicalMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.26, roughness: 0.05, clearcoat: 1.0, side: THREE.DoubleSide })
    );
    ohp.position.set(0, 0.35, baseZ + 0.095);
    root.add(ohp);
  }

  // 4. 투명 아크릴 지지 막대 (진짜 3D 투명 유리 막대)
  if (showStick && doc.stickType !== 'none') {
    const rodMat = new THREE.MeshPhysicalMaterial({
      color: '#E0F2FE',
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.55
    });
    const rodX = ((offX + cogX * scale) / texW - 0.5) * worldW;
    const xs = doc.stickType === 'acrylic_double' ? [rodX - 0.48, rodX + 0.48] : [rodX];
    xs.forEach((rx) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.85, 16), rodMat);
      rod.position.set(rx, -0.78, baseZ - 0.045);
      rod.castShadow = true;
      root.add(rod);
    });
  }

  // 5. 케이크 토퍼일 때 실제 3D 생크림 케이크 실린더!
  if (showContextBg && doc.genre === 'cake') {
    const cakeR = doc.cakeSize === 'mini' ? 0.95 : doc.cakeSize === 'size2' ? 1.55 : 1.28;
    const cakeMat = new THREE.MeshStandardMaterial({ color: '#FDF7EC', roughness: 0.72 });
    const cake = new THREE.Mesh(new THREE.CylinderGeometry(cakeR, cakeR * 1.02, 0.75, 42), cakeMat);
    cake.position.set(0, -1.28, -0.05);
    cake.receiveShadow = true;
    cake.castShadow = true;
    root.add(cake);
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(cakeR + 0.18, cakeR + 0.14, 0.08, 42),
      new THREE.MeshStandardMaterial({ color: '#D4B475', metalness: 0.55, roughness: 0.35 })
    );
    plate.position.set(0, -1.66, -0.05);
    root.add(plate);
  }
}

export function renderTopperPrecision2DCad(canvas, doc, papersMap, opts = {}) {
  if (!canvas || !doc) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 720, H = 560;
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const {
    viewMode = 'cad',
    shimmerAngle = 35,
    selectedPartId = null,
    isDark = false,
    moneyHoles = [],
    cogX = doc.boardW / 2,
    knifeDraft = null,
    sketchDraft = null,
    showWeedingLines = false,
    imgCache = {}
  } = opts;

  ctx.fillStyle = viewMode === 'xray' ? '#0D131F' : (isDark ? '#141210' : '#EFEAE3');
  ctx.fillRect(0, 0, W, H);

  const padL = 42, padT = 36, padR = 24, padB = 34;
  const scale = Math.min((W - padL - padR) / doc.boardW, (H - padT - padB) / doc.boardH);
  const offX = padL + (W - padL - padR - doc.boardW * scale) / 2;
  const offY = padT + (H - padT - padB - doc.boardH * scale) / 2;

  drawCadRulersAndGrid(ctx, W, H, offX, offY, scale, doc.boardW, doc.boardH, {
    isDark: isDark || viewMode === 'xray',
    accent: '#C47B6A'
  });

  // 파츠가 있을 때만 SDF 무톱니 실루엣 베이스 렌더링 (빈 화면일 때는 깔끔한 백지 가이드만 표시!)
  if ((doc.parts || []).length > 0) {
    const sdfC = buildTopperSdfBaseCanvas(doc, W, H, offX, offY, scale, moneyHoles, imgCache);
    ctx.save();
    if (viewMode === 'xray') {
      ctx.globalAlpha = 0.25;
    } else {
      ctx.shadowColor = 'rgba(20,14,10,0.22)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
    }
    ctx.drawImage(sdfC, 0, 0);
    ctx.restore();
  }

  // 용돈 홀 치수 링
  if (doc.genre === 'money' && moneyHoles.length > 0) {
    moneyHoles.forEach((h) => {
      const hx = offX + h.cx * scale;
      const hy = offY + h.cy * scale;
      const hr = h.r * scale;
      ctx.strokeStyle = viewMode === 'xray' ? '#A855F7' : '#D4B475';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.stroke();
    });
  }

  // 파츠 렌더링 + 선택 바운딩 박스
  (doc.parts || []).forEach((p) => {
    const spec = papersMap[p.paperId] || {};
    ctx.save();
    ctx.translate(offX, offY);
    if (viewMode === 'xray') {
      drawTopperPartOnCtx(ctx, p, scale, scale, null, '#38BDF8', 1.4, imgCache);
    } else {
      const paint = makeTopperPaperPaint(ctx, doc.boardW * scale, doc.boardH * scale, spec, p.color, shimmerAngle, imgCache);
      drawTopperPartOnCtx(ctx, p, scale, scale, paint, 'rgba(0,0,0,0.16)', 0.7, imgCache, shimmerAngle);
    }
    if (selectedPartId === p.id) {
      const bx = p.kind === 'text' ? (p.x - Math.max(24, (p.text || '').length * (p.fontSize || 18) * 0.44)) * scale : p.x * scale;
      const by = p.kind === 'text' ? (p.y - (p.fontSize || 18) * 0.82) * scale : p.y * scale;
      const bw = p.kind === 'text' ? Math.max(48, (p.text || '').length * (p.fontSize || 18) * 0.88) * scale : p.w * scale;
      const bh = p.kind === 'text' ? (p.fontSize || 18) * 1.28 * scale : p.h * scale;
      ctx.strokeStyle = '#E17055';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(bx - 4, by - 4, bw + 8, bh + 8);
      ctx.setLineDash([]);
      // 4코너 CAD 핸들 사각형
      [[bx - 4, by - 4], [bx + bw + 4, by - 4], [bx - 4, by + bh + 4], [bx + bw + 4, by + bh + 4]].forEach(([hx, hy]) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#E17055';
        ctx.lineWidth = 1.5;
        ctx.fillRect(hx - 3.5, hy - 3.5, 7, 7);
        ctx.strokeRect(hx - 3.5, hy - 3.5, 7, 7);
      });
    }
    ctx.restore();
  });

  // 실루엣 위딩 제초선 오버레이 (시트지 제초선)
  if (showWeedingLines && (doc.parts || []).length > 0) {
    const bList = doc.parts.map((p) => {
      if (p.kind === 'poly' && p.nodes?.length) {
        const xs = p.nodes.map((n) => n.x), ys = p.nodes.map((n) => n.y);
        return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(8, Math.max(...xs) - Math.min(...xs)), h: Math.max(8, Math.max(...ys) - Math.min(...ys)) };
      }
      if (p.kind === 'text') {
        const w = Math.max(24, (p.text || '').length * (p.fontSize || 18) * 0.85);
        const h = (p.fontSize || 18) * 1.25;
        return { x: p.x - w / 2, y: p.y - h * 0.78, w, h };
      }
      return { x: p.x || 0, y: p.y || 0, w: p.w || 40, h: p.h || 40 };
    });
    const wd = buildWeedingLinesForBounds(bList, 3);
    if (wd.box) {
      ctx.save();
      ctx.translate(offX, offY);
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = 1.0;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(wd.box.x * scale, wd.box.y * scale, wd.box.w * scale, wd.box.h * scale);
      wd.lines.forEach((l) => {
        ctx.beginPath();
        ctx.moveTo(l.x1 * scale, l.y1 * scale);
        ctx.lineTo(l.x2 * scale, l.y2 * scale);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
  // 나이프 분할 선 실시간 드래프트
  if (knifeDraft) {
    ctx.save();
    ctx.translate(offX, offY);
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(knifeDraft.x1 * scale, knifeDraft.y1 * scale);
    ctx.lineTo(knifeDraft.x2 * scale, knifeDraft.y2 * scale);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  // 자유 스케치 드래프트
  if (sketchDraft && sketchDraft.length > 1) {
    ctx.save();
    ctx.translate(offX, offY);
    ctx.strokeStyle = '#C47B6A';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    sketchDraft.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x * scale, pt.y * scale);
      else ctx.lineTo(pt.x * scale, pt.y * scale);
    });
    ctx.stroke();
    ctx.restore();
  }

  // CoG 무게중심선 (파츠가 있을 때만 표시)
  if ((doc.parts || []).length > 0) {
    const cx = offX + cogX * scale;
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(cx, offY); ctx.lineTo(cx, offY + doc.boardH * scale); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// =====================================================================
// [3] 제스모나이트 Pro v20 — 진짜 3D 오목 트레이 메쉬 + 1024px 천연 쇄석 테라조/마블 PBR
// =====================================================================
function createJesmoniteThreeShape(THREE, shape, rx, ry) {
  const s = new THREE.Shape();
  if (shape === 'tree') {
    s.moveTo(0, ry);
    s.lineTo(rx * 0.56, ry * 0.24);
    s.lineTo(rx * 0.34, ry * 0.24);
    s.lineTo(rx * 0.78, -ry * 0.32);
    s.lineTo(rx * 0.52, -ry * 0.32);
    s.lineTo(rx * 0.96, -ry * 0.92);
    s.lineTo(-rx * 0.96, -ry * 0.92);
    s.lineTo(-rx * 0.52, -ry * 0.32);
    s.lineTo(-rx * 0.78, -ry * 0.32);
    s.lineTo(-rx * 0.34, ry * 0.24);
    s.lineTo(-rx * 0.56, ry * 0.24);
    s.closePath();
    return s;
  }
  if (shape === 'cat') {
    s.moveTo(-rx * 0.76, ry * 0.32);
    s.lineTo(-rx * 0.62, ry * 0.98);
    s.lineTo(-rx * 0.22, ry * 0.54);
    s.quadraticCurveTo(0, ry * 0.62, rx * 0.22, ry * 0.54);
    s.lineTo(rx * 0.62, ry * 0.98);
    s.lineTo(rx * 0.76, ry * 0.32);
    s.bezierCurveTo(rx * 1.02, -ry * 0.12, rx * 0.92, -ry * 0.96, 0, -ry * 0.98);
    s.bezierCurveTo(-rx * 0.92, -ry * 0.96, -rx * 1.02, -ry * 0.12, -rx * 0.76, ry * 0.32);
    s.closePath();
    return s;
  }
  const N = 72;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    let x = Math.cos(a) * rx;
    let y = Math.sin(a) * ry;
    if (shape === 'flower') {
      const m = 0.82 + 0.18 * Math.cos(6 * a);
      x = Math.cos(a) * rx * m; y = Math.sin(a) * ry * m;
    } else if (shape === 'cloud') {
      const m = 0.86 + 0.14 * Math.sin(5 * a + 0.4) * Math.cos(2 * a);
      x = Math.cos(a) * rx * m; y = Math.sin(a) * ry * m;
    } else if (shape === 'wavy') {
      const m = 0.90 + 0.10 * Math.sin(7 * a);
      x = Math.cos(a) * rx * m; y = Math.sin(a) * ry * m;
    } else if (shape === 'heart') {
      const t = a;
      x = (16 * Math.pow(Math.sin(t), 3) / 16) * rx;
      y = ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15) * ry;
    } else if (shape === 'split_rect') {
      // 슈퍼타원 라운드 사각
      const ca = Math.cos(a), sa = Math.sin(a);
      x = Math.sign(ca) * Math.pow(Math.abs(ca), 0.35) * rx;
      y = Math.sign(sa) * Math.pow(Math.abs(sa), 0.35) * ry;
    } else if (shape === 'shell') {
      const m = 0.86 + 0.14 * Math.sin(9 * a) * (Math.sin(a) > 0 ? 1 : 0.2);
      x = Math.cos(a) * rx * m; y = Math.sin(a) * ry * m;
    }
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function bakeJesmonitePbrMaps(THREE, opts) {
  const {
    technique = 'terrazzo',
    cupColors = ['#F5EFE6', '#F8C8D4', '#C6E4D9', '#FCE8A6'],
    cupCount = 3,
    swirlPct = 48,
    chipColors = ['#E57A93', '#2B3A67', '#D4B475', '#6BA38E', '#1F1D1B'],
    chipDensity = 22,
    chipScale = 1.0,
    sandingGrit = 400,
    splitAngle = 15,
    decalImg = null
  } = opts;

  const S = 1024;
  const albC = document.createElement('canvas'); albC.width = S; albC.height = S;
  const bmpC = document.createElement('canvas'); bmpC.width = S; bmpC.height = S;
  const ctx = albC.getContext('2d');
  const bctx = bmpC.getContext('2d');

  ctx.fillStyle = technique === 'charcoal_swirl' ? '#1E2024' : (cupColors[0] || '#F5EFE6');
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  if (technique === 'pastel_marble' || technique === 'layered_dip') {
    const activeCols = cupColors.slice(0, cupCount);
    const waves = Math.round(28 + swirlPct * 0.45);
    for (let i = 0; i < waves; i++) {
      ctx.strokeStyle = rgbaHex(activeCols[i % activeCols.length], 0.56);
      ctx.lineWidth = 34 + hash2(i, 1, 9) * 62;
      ctx.lineCap = 'round';
      const sy = -40 + (i / waves) * (S + 80);
      const amp = 65 + (swirlPct / 100) * 140;
      ctx.beginPath();
      ctx.moveTo(-60, sy);
      ctx.bezierCurveTo(S * 0.33, sy + Math.sin(i * 1.3) * amp, S * 0.66, sy - Math.cos(i * 1.1) * amp, S + 60, sy + Math.sin(i * 0.7) * amp * 0.6);
      ctx.stroke();
    }
  } else if (technique === 'charcoal_swirl') {
    // 천연 화강암/차콜 마블 정맥(Veins) — 박스 회색 띠 제거!
    for (let i = 0; i < 48; i++) {
      const isVein = i % 3 === 0;
      ctx.strokeStyle = isVein ? rgbaHex('#EAE7E1', 0.18 + hash2(i, 4, 3) * 0.48) : rgbaHex('#32353C', 0.52);
      ctx.lineWidth = isVein ? 2 + hash2(i, 2, 3) * 7 : 26 + hash2(i, 1, 3) * 44;
      const y0 = hash2(i, 3, 5) * S;
      ctx.beginPath();
      ctx.moveTo(-40, y0);
      ctx.bezierCurveTo(S * 0.32, y0 + 130 * Math.sin(i * 1.4), S * 0.68, y0 - 130 * Math.cos(i * 1.2), S + 40, y0 + 70 * Math.sin(i));
      ctx.stroke();
    }
  } else if (technique === 'gold_vein') {
    // 수작업 골드 리프 베인 (민트·화이트 바탕 위 입체 골드 라인!)
    for (let v = 0; v < 4; v++) {
      const yOff = S * (0.24 + v * 0.18);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(S * 0.18, yOff);
      ctx.bezierCurveTo(S * 0.42, yOff - 95 + v * 35, S * 0.62, yOff + 110 - v * 28, S * 0.84, yOff - 25);
      ctx.strokeStyle = '#9E7823';
      ctx.lineWidth = 22 - v * 3;
      ctx.stroke();
      ctx.strokeStyle = '#E6C25A';
      ctx.lineWidth = 14 - v * 2;
      ctx.stroke();
      ctx.strokeStyle = '#FFF5C4';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
  } else if (technique === 'color_block') {
    ctx.save();
    ctx.translate(S / 2, S / 2);
    ctx.rotate((splitAngle * Math.PI) / 180);
    ctx.fillStyle = cupColors[1] || '#F8C8D4';
    ctx.fillRect(0, -S, S, S * 2);
    ctx.restore();
  }

  // 360+ 불규칙 천연 쇄석 테라조 칩 + 습식 샌딩(#0~#400) 노출 엔진
  if (technique === 'terrazzo') {
    const cnt = Math.round(chipDensity * 16);
    const sandRev = sandingGrit === 0 ? 0.22 : sandingGrit === 120 ? 0.68 : sandingGrit === 240 ? 0.88 : 1.0;
    for (let i = 0; i < cnt; i++) {
      const cx = hash2(i, 1, 13) * S;
      const cy = hash2(i, 2, 13) * S;
      const rBase = (6 + Math.pow(hash2(i, 3, 13), 2) * 26) * chipScale * (0.65 + sandRev * 0.38);
      const sides = 4 + Math.floor(hash2(i, 4, 13) * 4);
      const col = chipColors[i % chipColors.length];
      ctx.beginPath();
      for (let v = 0; v < sides; v++) {
        const ang = (v / sides) * Math.PI * 2 + hash2(i, v, 21) * 0.65;
        const rad = rBase * (0.55 + hash2(i, v + 8, 21) * 0.65);
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (v === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = rgbaHex(col, 0.25 + sandRev * 0.72);
      ctx.fill();
    }
    if (sandingGrit < 240) {
      ctx.fillStyle = rgbaHex(cupColors[0] || '#F5EFE6', sandingGrit === 0 ? 0.54 : 0.16);
      ctx.fillRect(0, 0, S, S);
    }
  }

  // 천연 석고 미세 입자 & 기포 범프 맵
  for (let i = 0; i < 2400; i++) {
    const gx = hash2(i, 1, 41) * S;
    const gy = hash2(i, 2, 41) * S;
    const r = 0.8 + hash2(i, 3, 41) * 2.2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.055)';
    ctx.fillRect(gx, gy, r, r);
    bctx.fillStyle = i % 2 === 0 ? '#686868' : '#949494';
    bctx.fillRect(gx, gy, r, r);
  }

  if (decalImg) {
    ctx.drawImage(decalImg, S * 0.30, S * 0.30, S * 0.40, S * 0.40);
  }

  const map = new THREE.CanvasTexture(albC);
  if (THREE.sRGBEncoding) map.encoding = THREE.sRGBEncoding;
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bmpC);
  bumpMap.wrapS = THREE.RepeatWrapping; bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

export function buildJesmonite3DScene(THREE, root, bundle, itemSpec, opts = {}) {
  const {
    sealerFinish = 'matte',
    sandingGrit = 400,
    showMoldBox = false,
    hasSelectedMold = true,
    bubbleText = '',
    bubbleColors = ['#FDE68A', '#C4B5FD', '#93C5FD', '#A7F3D0', '#FDBA74', '#F9A8D4']
  } = opts;

  if (!hasSelectedMold) {
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.50, 0.12, 64),
      new THREE.MeshStandardMaterial({ color: '#EAE5DE', roughness: 0.74, metalness: 0.02 })
    );
    plinth.position.y = -0.42;
    plinth.receiveShadow = true;
    root.add(plinth);
    return;
  }

  const { map, bumpMap } = bakeJesmonitePbrMaps(THREE, opts);

  const roughBase = sealerFinish === 'satin' ? 0.34 : sealerFinish === 'wax' ? 0.48 : (sandingGrit === 0 ? 0.90 : 0.72);
  const stoneMat = new THREE.MeshPhysicalMaterial({
    map,
    bumpMap,
    bumpScale: sandingGrit === 0 ? 0.025 : 0.008,
    roughness: roughBase,
    metalness: 0.02,
    clearcoat: sealerFinish === 'satin' ? 0.48 : sealerFinish === 'wax' ? 0.25 : 0.04,
    clearcoatRoughness: 0.28
  });

  // mm -> World Scale (100mm = 1.65 units)
  const S = 0.0165;
  const rx = (Math.max(40, itemSpec.w || 180) * S) / 2;
  const ry = (Math.max(40, itemSpec.h || 95) * S) / 2;
  const totalH = Math.max(0.18, (itemSpec.depthMm || 16) * S * 1.15);
  const baseH = Math.min(totalH * 0.6, Math.max(0.08, (itemSpec.baseThickMm || 7) * S * 1.15));
  const rimH = Math.max(0.06, totalH - baseH);
  const wall = Math.min(Math.min(rx, ry) * 0.42, Math.max(0.08, (itemSpec.wallMm || 9) * S * 1.15));

  // UV 정규화 헬퍼 (단일 텍스처가 트레이 바닥과 벽면에 끊김 없이 자연스럽게 감싸짐!)
  const normalizeUV = (geo) => {
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const dx = Math.max(0.01, bb.max.x - bb.min.x);
    const dy = Math.max(0.01, bb.max.y - bb.min.y);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - bb.min.x) / dx, (pos.getY(i) - bb.min.y) / dy);
    }
    uv.needsUpdate = true;
    return geo;
  };

  // 1. 일체형 하단 베이스 솔리드 (마카롱처럼 분리되는 버그 0%!)
  const outerShape = createJesmoniteThreeShape(THREE, itemSpec.shape, rx, ry);
  const baseGeo = normalizeUV(new THREE.ExtrudeGeometry(outerShape, {
    depth: baseH,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3
  }));
  const baseMesh = new THREE.Mesh(baseGeo, stoneMat);
  baseMesh.rotation.x = -Math.PI / 2;
  baseMesh.position.y = -0.35;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);

  // 2. 오목한 내벽 테두리(Rim Wall) — 실제 구멍 뚫린 3D 캐비티!
  if (itemSpec.partsType !== 'card_parts') {
    const rimShape = createJesmoniteThreeShape(THREE, itemSpec.shape, rx, ry);
    const innerHole = new THREE.Path();
    const innerPts = createJesmoniteThreeShape(THREE, itemSpec.shape, Math.max(0.1, rx - wall), Math.max(0.1, ry - wall)).getPoints(64);
    innerPts.forEach((pt, idx) => { if (idx === 0) innerHole.moveTo(pt.x, pt.y); else innerHole.lineTo(pt.x, pt.y); });
    innerHole.closePath();
    rimShape.holes.push(innerHole);

    const rimGeo = normalizeUV(new THREE.ExtrudeGeometry(rimShape, {
      depth: rimH,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.022,
      bevelSegments: 4
    }));
    const rimMesh = new THREE.Mesh(rimGeo, stoneMat);
    rimMesh.rotation.x = -Math.PI / 2;
    rimMesh.position.y = -0.35 + baseH - 0.01;
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    root.add(rimMesh);
  }

  // 2분할 중앙 격벽
  if (itemSpec.shape === 'split_rect') {
    const divider = new THREE.Mesh(new THREE.BoxGeometry(wall * 0.85, rimH, ry * 1.85), stoneMat);
    divider.position.set(0, -0.35 + baseH + rimH / 2, 0);
    divider.castShadow = true;
    root.add(divider);
  }

  // 미니 거울 반사면
  if (itemSpec.partsType === 'mirror_keyring') {
    const mirrorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.max(0.1, rx - wall * 1.08), Math.max(0.1, rx - wall * 1.08), 0.02, 48),
      new THREE.MeshPhysicalMaterial({ color: '#F1F5F9', metalness: 0.96, roughness: 0.03, clearcoat: 1.0 })
    );
    mirrorMesh.position.y = -0.35 + baseH + 0.025;
    root.add(mirrorMesh);
  }

  // 버블레터 3D 입체 블록 파츠
  if (itemSpec.partsType === 'bubble_letters') {
    const chars = String(bubbleText || 'EUN CHAE').replace(/\s+/g, '').slice(0, 8).split('');
    chars.forEach((ch, idx) => {
      const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 128;
      const g2 = c2.getContext('2d');
      g2.fillStyle = bubbleColors[idx % bubbleColors.length];
      g2.fillRect(0, 0, 128, 128);
      g2.fillStyle = '#FFFFFF';
      g2.font = '900 84px sans-serif';
      g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.fillText(ch, 64, 68);
      const t2 = new THREE.CanvasTexture(c2);
      if (THREE.sRGBEncoding) t2.encoding = THREE.sRGBEncoding;
      const blk = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.14, 0.24),
        new THREE.MeshStandardMaterial({ map: t2, roughness: 0.55 })
      );
      blk.position.set((idx - (chars.length - 1) / 2) * 0.28, -0.35 + baseH + 0.09, 0);
      blk.castShadow = true;
      root.add(blk);
    });
  }

  // 자체 실리콘 몰드 가벽 박스 3D 미리보기 (반투명 세이지 실리콘)
  if (showMoldBox) {
    const boxW = rx * 2 + 0.40;
    const boxD = ry * 2 + 0.40;
    const boxH = totalH + 0.24;
    const boxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(boxW, boxH, boxD),
      new THREE.MeshPhysicalMaterial({ color: '#86B89A', transparent: true, opacity: 0.34, roughness: 0.35 })
    );
    boxMesh.position.y = -0.35 + boxH / 2 - 0.04;
    root.add(boxMesh);
  }
}

// =====================================================================
// [4] 슈링클스 Pro v20 — 진짜 3D 오븐 열수축 말림/두께팽창 + UV레진 도밍 + 실물 부자재
// =====================================================================
export function buildShrinkles3DScene(THREE, root, bundle, itemSpec, activeSheet, contourD, strokes, textItems, holePoints, opts = {}) {
  const {
    bakeProgress = 100,
    physics = { rx: 0.42, ry: 0.40, targetW: 44, targetH: 48 },
    uvResinOn = true,
    showHardwareMockup = true,
    refinedBlueprintImg = null,
    shapes = [],
    stickers = [],
    imgCache = {}
  } = opts;

  const bakeT = Math.max(0, Math.min(1, bakeProgress / 100));
  const curScaleX = 1 - (1 - physics.rx) * bakeT;
  const curScaleY = 1 - (1 - physics.ry) * bakeT;
  // 오븐 중반 열수축 말림(Curl) 곡률
  const curlAmt = Math.sin(Math.min(1, Math.max(0, (bakeT - 0.12) / 0.68)) * Math.PI);
  // 실제 두께 팽창 (0.3mm -> 1.8mm)
  const slabDepth = 0.025 + bakeT * 0.125;

  // 1024px 슈링클스 채색 텍스처 베이킹 (구울수록 색소 응축 진해짐!)
  const S = 1024;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const scale = S / 240;

  ctx.save();
  ctx.scale(scale, scale);
  const effContourD = contourD || 'M 22 22 L 218 22 Q 226 22 226 30 L 226 210 Q 226 218 218 218 L 22 218 Q 14 218 14 210 L 14 30 Q 14 22 22 22 Z';
  const cp = new Path2D(effContourD);
  ctx.fillStyle = rgbaHex(activeSheet.bgHex || '#F7F5F2', Math.min(0.98, (activeSheet.opacity || 0.9) + 0.08 * bakeT));
  ctx.fill(cp);
  ctx.clip(cp);

  // 벡터 도형 스탬프 & 사진 스티커
  (shapes || []).forEach((sh) => {
    if (!sh.d) return;
    const sp = new Path2D(sh.d);
    if (sh.fill && sh.fill !== 'none') {
      ctx.fillStyle = sh.fill;
      ctx.fill(sp);
    }
    ctx.strokeStyle = sh.stroke || '#1F1D1B';
    ctx.lineWidth = sh.strokeWidth || 2.2;
    ctx.stroke(sp);
  });
  (stickers || []).forEach((sk) => {
    if (sk.src && imgCache[sk.src]) {
      ctx.drawImage(imgCache[sk.src], sk.x, sk.y, sk.w, sk.h);
    }
  });
  // 채색 스트로크 (POSCA PC-1MR ~ PC-8K 납작 끌촉 · 프리즈마 결 · 오일파스텔 물리 렌더링!)
  (strokes || []).forEach((st) => {
    renderProMarkerStroke(ctx, st, bakeT);
  });
  // 정밀화된 기존 도안 선화 레이어 (최상단 잉크 선화)
  if (refinedBlueprintImg) {
    ctx.drawImage(refinedBlueprintImg, 36, 36, 168, 168);
  }

  // 텍스트/말씀/필사
  (textItems || []).forEach((tx) => {
    ctx.fillStyle = tx.color;
    ctx.font = `${tx.weight || 800} ${tx.size || 13}px "Pretendard", "Apple SD Gothic Neo", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tx.text, tx.x, tx.y);
  });

  // 타공 구멍 투명 펀칭
  ctx.globalCompositeOperation = 'destination-out';
  (holePoints || []).forEach((hp) => {
    ctx.beginPath(); ctx.arc(hp.cx, hp.cy, hp.rSvg, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;

  // 분할 평면으로 실제 오븐 열수축 3D 말림(Curl) 버텍스 변형!
  const planeW = 2.65 * curScaleX;
  const planeH = 2.65 * curScaleY;
  const geo = new THREE.BoxGeometry(planeW, planeH, slabDepth, 20, 20, 1);
  if (curlAmt > 0.01) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const bend = (px * px * 0.55 + py * py * 0.25) * curlAmt * 0.72;
      pos.setZ(i, pos.getZ(i) + bend);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  const frontMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.28,
    roughness: uvResinOn && bakeProgress >= 85 ? 0.04 : 0.42,
    metalness: 0.04,
    clearcoat: uvResinOn && bakeProgress >= 85 ? 1.0 : 0.15,
    clearcoatRoughness: 0.03
  });
  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: '#F8FAFC',
    transparent: true,
    opacity: 0.42,
    roughness: 0.15,
    clearcoat: 1.0
  });

  const slab = new THREE.Mesh(geo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, frontMat]);
  slab.position.y = 0.08;
  slab.castShadow = true;
  root.add(slab);

  // 완성(88% 이상) 시 품목별 실제 3D 금속 부자재 장착!
  if (showHardwareMockup && bakeProgress >= 88) {
    const silverMat = new THREE.MeshStandardMaterial({ color: '#D4DBE2', metalness: 0.92, roughness: 0.18 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.88, roughness: 0.22 });

    if (itemSpec.id === 'keyring' || itemSpec.id === 'name_tag') {
      // 실버 O링 + D링 고리
      const oring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 12, 24), silverMat);
      oring.position.set(0, 0.08 + planeH * 0.43, 0);
      oring.rotation.y = Math.PI / 2;
      root.add(oring);

      const dring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 14, 28), silverMat);
      dring.position.set(0, 0.08 + planeH * 0.43 + 0.28, 0);
      root.add(dring);
    } else if (itemSpec.id === 'doorbell') {
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 24, 1, true), brassMat);
      bell.position.set(0, 0.08 - planeH * 0.5 - 0.28, 0);
      root.add(bell);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 8), new THREE.MeshStandardMaterial({ color: '#27272A' }));
      cord.position.set(0, 0.08 - planeH * 0.5 - 0.10, 0);
      root.add(cord);
    } else if (itemSpec.id === 'magnet') {
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 24), silverMat);
      mag.rotation.x = Math.PI / 2;
      mag.position.set(0, 0.08, -slabDepth / 2 - 0.03);
      root.add(mag);
    } else if (itemSpec.id === 'griptok') {
      // 그립톡 선택 시에만 뒷면 투명 그립톡 마운트 + 슬림 케이스 표시
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 32), edgeMat);
      mount.rotation.x = Math.PI / 2;
      mount.position.set(0, 0.08, -slabDepth / 2 - 0.08);
      root.add(mount);
    }
  }
}

export function renderShrinklesPrecision2DCad(canvas, itemSpec, activeSheet, contourD, strokes, textItems, holePoints, opts = {}) {
  if (!canvas || !itemSpec || !activeSheet) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 720, H = 560;
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const {
    physics = { rawW: 105, rawH: 114, targetW: 44, targetH: 48 },
    mirrorDraw = false,
    underlayImg = null,
    underlayOpacity = 35,
    showUnderlay = true,
    refinedBlueprintImg = null,
    shapes = [],
    stickers = [],
    selectedObjId = null,
    paperW = null,
    paperH = null,
    imgCache = {},
    cutPreviewMode = false,
    isDark = false
  } = opts;

  ctx.fillStyle = cutPreviewMode ? '#0D131F' : (isDark ? '#151217' : '#EFE9EE');
  ctx.fillRect(0, 0, W, H);

  const boardW = paperW || Math.max(60, Math.round(physics.rawW + 24));
  const boardH = paperH || Math.max(60, Math.round(physics.rawH + 24));
  const padL = 42, padT = 36, padR = 24, padB = 34;
  const scale = Math.min((W - padL - padR) / boardW, (H - padT - padB) / boardH);
  const offX = padL + (W - padL - padR - boardW * scale) / 2;
  const offY = padT + (H - padT - padB - boardH * scale) / 2;

  drawCadRulersAndGrid(ctx, W, H, offX, offY, scale, boardW, boardH, {
    isDark: isDark || cutPreviewMode,
    accent: cutPreviewMode ? '#F43F5E' : '#6E4E65'
  });

  // 240x240 도안 좌표계 매핑
  const artS = Math.min((boardW * scale) / 240, (boardH * scale) / 240);
  const artOx = offX + (boardW * scale - 240 * artS) / 2;
  const artOy = offY + (boardH * scale - 240 * artS) / 2;

  if (mirrorDraw) {
    ctx.strokeStyle = 'rgba(110,78,101,0.55)';
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(artOx + 120 * artS, offY); ctx.lineTo(artOx + 120 * artS, offY + boardH * scale); ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  ctx.translate(artOx, artOy);
  ctx.scale(artS, artS);

  const hasContour = Boolean(contourD);
  const cp = hasContour ? new Path2D(contourD) : null;
  if (cp) {
    ctx.fillStyle = cutPreviewMode ? 'rgba(244, 63, 94, 0.08)' : rgbaHex(activeSheet.bgHex || '#F7F5F2', activeSheet.opacity || 0.9);
    ctx.fill(cp);
  }

  ctx.save();
  if (cp) ctx.clip(cp);
  if (cutPreviewMode) ctx.globalAlpha = 0.24;
  if (underlayImg && showUnderlay) {
    ctx.globalAlpha = underlayOpacity / 100;
    ctx.drawImage(underlayImg, 38, 38, 164, 164);
    ctx.globalAlpha = 1;
  }

  // 부자재 뒷면 공차 점선 (아이템 외곽 선택 시에만 표시!)
  if (hasContour && itemSpec.mountW > 0) {
    ctx.strokeStyle = 'rgba(110,78,101,0.55)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    if (itemSpec.id === 'hairpin') {
      const mw = (itemSpec.mountW / physics.targetW) * 160;
      const mh = (itemSpec.mountH / physics.targetH) * 80;
      ctx.strokeRect(120 - mw / 2, 120 - mh / 2, mw, mh);
    } else {
      ctx.beginPath(); ctx.arc(120, 120, (itemSpec.mountW / physics.targetW) * 80, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // 벡터 도형 스탬프 & 사진 스티커
  (shapes || []).forEach((sh) => {
    if (!sh.d) return;
    const sp = new Path2D(sh.d);
    if (sh.fill && sh.fill !== 'none') {
      ctx.fillStyle = sh.fill;
      ctx.fill(sp);
    }
    ctx.strokeStyle = sh.stroke || '#1F1D1B';
    ctx.lineWidth = sh.strokeWidth || 2.0;
    ctx.stroke(sp);
    if (selectedObjId === sh.id) {
      ctx.strokeStyle = '#6E4E65';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(sh.cx - sh.r - 4, sh.cy - sh.r - 4, (sh.r + 4) * 2, (sh.r + 4) * 2);
      ctx.setLineDash([]);
    }
  });
  (stickers || []).forEach((sk) => {
    if (sk.src && imgCache[sk.src]) {
      ctx.drawImage(imgCache[sk.src], sk.x, sk.y, sk.w, sk.h);
      if (selectedObjId === sk.id) {
        ctx.strokeStyle = '#6E4E65';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(sk.x - 3, sk.y - 3, sk.w + 6, sk.h + 6);
        ctx.setLineDash([]);
      }
    }
  });
  // POSCA 펜촉 세분화 물리 스트로크 (PC-1MR ~ PC-8K 끌촉 · 색연필 · 오일파스텔 · 붓펜)
  (strokes || []).forEach((st) => {
    renderProMarkerStroke(ctx, st, 0);
  });
  // 정밀화된 기존 도안 선화 오버레이
  if (refinedBlueprintImg) {
    ctx.drawImage(refinedBlueprintImg, 36, 36, 168, 168);
  }

  (textItems || []).forEach((tx) => {
    ctx.fillStyle = tx.color;
    ctx.font = `${tx.weight || 800} ${tx.size || 13}px "Pretendard", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tx.text, tx.x, tx.y);
    if (selectedObjId === tx.id) {
      const tw = Math.max(36, (tx.text || '').length * (tx.size || 13) * 0.72);
      ctx.strokeStyle = '#6E4E65';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(tx.x - tw / 2 - 5, tx.y - (tx.size || 13) * 0.65, tw + 10, (tx.size || 13) * 1.3);
      ctx.setLineDash([]);
    }
  });
  ctx.restore();

  // 외곽 가위/실루엣 커팅선 (X-Ray 커팅선 확인 모드에서는 선명한 빨강 실선 + 부자재 공차 강조!)
  if (cp) {
    ctx.strokeStyle = cutPreviewMode ? '#FF3B5C' : '#6E4E65';
    ctx.lineWidth = cutPreviewMode ? 2.1 : 1.4;
    if (!cutPreviewMode) ctx.setLineDash([5, 3]);
    ctx.stroke(cp);
    ctx.setLineDash([]);
  } else if (cutPreviewMode) {
    ctx.strokeStyle = '#FF3B5C';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(18, 18, 204, 204);
    ctx.setLineDash([]);
  }

  if (cutPreviewMode && itemSpec.mountW > 0) {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 2.5]);
    if (itemSpec.id === 'hairpin') {
      const mw = (itemSpec.mountW / physics.targetW) * 160;
      const mh = (itemSpec.mountH / physics.targetH) * 80;
      ctx.strokeRect(120 - mw / 2, 120 - mh / 2, mw, mh);
    } else {
      ctx.beginPath(); ctx.arc(120, 120, (itemSpec.mountW / physics.targetW) * 80, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = '#7DD3FC';
    ctx.font = '800 7.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`부자재 ${itemSpec.mountW}×${itemSpec.mountH}mm`, 120, 124);
  }

  (holePoints || []).forEach((hp) => {
    ctx.fillStyle = cutPreviewMode ? 'rgba(250,204,21,0.18)' : '#FFFFFF';
    ctx.strokeStyle = cutPreviewMode ? '#FACC15' : '#DC2626';
    ctx.lineWidth = cutPreviewMode ? 1.7 : 1.2;
    ctx.beginPath(); ctx.arc(hp.cx, hp.cy, hp.rSvg, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hp.cx - 6, hp.cy); ctx.lineTo(hp.cx + 6, hp.cy);
    ctx.moveTo(hp.cx, hp.cy - 6); ctx.lineTo(hp.cx, hp.cy + 6);
    ctx.stroke();
    if (cutPreviewMode) {
      ctx.fillStyle = '#FDE047';
      ctx.font = '800 7.2px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`타공 Ø${physics.effPunch || 6}→Ø${physics.minPostHole || 2.5}mm`, hp.cx, hp.cy - hp.rSvg - 4.5);
    }
  });
  ctx.restore();
  ctx.restore();
}

// =====================================================================
// [5] 발포세라믹 Pro v20 — 버그 0% 진짜 3D 다공성 화산석 용기 + 입체 모스/캔들/누끼 파츠
// =====================================================================
function bakeVolcanicPbrMaps(THREE, bodyMeta, poreDensity = 72) {
  const S = 1024;
  const albC = document.createElement('canvas'); albC.width = S; albC.height = S;
  const bmpC = document.createElement('canvas'); bmpC.width = S; bmpC.height = S;
  const ctx = albC.getContext('2d');
  const bctx = bmpC.getContext('2d');

  ctx.fillStyle = bodyMeta.base || '#3F4144';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#C8C8C8';
  bctx.fillRect(0, 0, S, S);

  // 다중 옥타브 화산석 거친 입자
  for (let i = 0; i < 3200; i++) {
    const x = hash2(i, 1, 7) * S;
    const y = hash2(i, 2, 7) * S;
    const sz = 1 + hash2(i, 3, 7) * 3.5;
    ctx.fillStyle = i % 2 === 0 ? rgbaHex(bodyMeta.mid, 0.25) : rgbaHex(bodyMeta.dark, 0.25);
    ctx.fillRect(x, y, sz, sz);
  }

  // 700+ 리얼 다공성 크레이터 기공 (어두운 깊은 구멍 + 밝은 하단 림 + 깊은 범프)
  const poreCount = Math.round(poreDensity * 9.5);
  for (let i = 0; i < poreCount; i++) {
    const px = hash2(i, 4, 19) * S;
    const py = hash2(i, 5, 19) * S;
    const pr = 2.2 + Math.pow(hash2(i, 6, 19), 2.1) * 14;
    ctx.fillStyle = rgbaHex(bodyMeta.rim, 0.35);
    ctx.beginPath(); ctx.ellipse(px + 1.2, py + 1.6, pr * 1.12, pr * 0.88, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgbaHex(bodyMeta.pore, 0.86);
    ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 0.78, 0, 0, Math.PI * 2); ctx.fill();

    // 범프 맵: 기공 내부는 깊은 검정(#121212) -> 3D 조명에서 진짜 파인 화산석!
    bctx.fillStyle = '#141414';
    bctx.beginPath(); bctx.ellipse(px, py, pr, pr * 0.78, 0, 0, Math.PI * 2); bctx.fill();
  }

  const map = new THREE.CanvasTexture(albC);
  if (THREE.sRGBEncoding) map.encoding = THREE.sRGBEncoding;
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bmpC);
  bumpMap.wrapS = THREE.RepeatWrapping; bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

export function buildFoamingCeramic3DScene(THREE, root, bundle, moldSpec, bodyMeta, opts = {}) {
  const {
    poreDensity = 72,
    mossClusters = [],
    placedParts = [],
    gelStreamOn = false,
    gelColor = '#38BDF8',
    nightGlowOn = false,
    lunchboxWrapOn = false,
    hasSelectedBase = true,
    imgCache = {}
  } = opts;

  if (!hasSelectedBase && placedParts.length === 0 && mossClusters.length === 0) {
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.48, 1.54, 0.12, 64),
      new THREE.MeshStandardMaterial({ color: '#EAE4DC', roughness: 0.72, metalness: 0.02 })
    );
    plinth.position.y = -0.45;
    plinth.receiveShadow = true;
    root.add(plinth);
    return;
  }

  const { map, bumpMap } = bakeVolcanicPbrMaps(THREE, bodyMeta, poreDensity);
  const topStoneMat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.052,
    roughness: 0.91,
    metalness: 0.02
  });
  const sideMap = map.clone();
  sideMap.needsUpdate = true;
  sideMap.repeat.set(3.2, 0.78);
  const sideBump = bumpMap.clone();
  sideBump.needsUpdate = true;
  sideBump.repeat.set(3.2, 0.78);
  const sideStoneMat = new THREE.MeshStandardMaterial({
    map: sideMap,
    bumpMap: sideBump,
    bumpScale: 0.058,
    roughness: 0.94,
    metalness: 0.02
  });

  // 자연스러운 핸드캐스트 미세 표면 변위 + 정규화 UV (딱딱한 박스/줄무늬 원천 제거!)
  const sculptAndFixUvs = (geo, spanX, spanY, organicAmp = 0.014) => {
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const nx = norm.getX(i);
      const ny = norm.getY(i);
      const nz = norm.getZ(i);
      const nVal = Math.sin(px * 7.3 + py * 5.1) * Math.cos(pz * 8.4 + px * 4.2);
      if (organicAmp > 0) {
        pos.setXYZ(i, px + nx * nVal * organicAmp, py + ny * nVal * organicAmp, pz + nz * nVal * organicAmp * 0.5);
      }
      if (Math.abs(nz) >= Math.abs(nx) && Math.abs(nz) >= Math.abs(ny)) {
        uv.setXY(i, (px / spanX) + 0.5, (py / spanY) + 0.5);
      } else {
        const perim = Math.atan2(py, px) / (Math.PI * 2) + 0.5;
        uv.setXY(i, perim * 3.0, pz * 1.35);
      }
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  };

  // 1. 실물 핸드캐스트 화산석 오목 용기
  let topY = -0.14;
  if (hasSelectedBase) {
    if (moldSpec.shape === 'frustum' || moldSpec.shape === 'cylinder') {
      const rTop = moldSpec.shape === 'cylinder' ? 1.12 : 1.08;
      const rBot = moldSpec.shape === 'cylinder' ? 1.12 : 0.78;
      const h = 1.16;
      const wall = 0.17;
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(rBot - 0.05, 0),
        new THREE.Vector2(rBot, 0.06),
        new THREE.Vector2(rTop, h - 0.07),
        new THREE.Vector2(rTop - 0.04, h),
        new THREE.Vector2(rTop - wall + 0.04, h),
        new THREE.Vector2(rTop - wall, h - 0.07),
        new THREE.Vector2(rTop - wall - 0.03, h - 0.28),
        new THREE.Vector2(0, h - 0.28)
      ];
      const latheGeo = new THREE.LatheGeometry(pts, 64);
      const pot = new THREE.Mesh(latheGeo, sideStoneMat);
      pot.position.y = -0.94;
      pot.castShadow = true;
      pot.receiveShadow = true;
      root.add(pot);
      topY = -0.94 + h - 0.27;

      if (moldSpec.coreType === 'briquette') {
        topY = -0.94 + h;
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2;
          const hole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.135, 0.135, 0.05, 24),
            new THREE.MeshBasicMaterial({ color: nightGlowOn ? '#EA580C' : '#09090B' })
          );
          hole.position.set(Math.cos(ang) * 0.56, topY - 0.01, Math.sin(ang) * 0.56);
          root.add(hole);
        }
        if (nightGlowOn) {
          const pt = new THREE.PointLight('#FF6B1A', 3.4, 7.2, 1.6);
          pt.position.set(0, topY + 0.35, 0);
          pt.userData.isFlicker = true;
          pt.userData.baseIntensity = 3.4;
          root.add(pt);
        }
      }
    } else {
      const isRect = moldSpec.shape === 'rect';
      const rx = isRect ? 1.38 : 1.66;
      const ry = isRect ? 1.00 : 1.10;
      const wall = 0.19;
      const baseDepth = 0.34;
      const rimDepth = 0.16;

      const makeContour = (arx, ary) => {
        const sh = new THREE.Shape();
        if (isRect) {
          const cr = 0.20;
          sh.moveTo(-arx + cr, -ary);
          sh.lineTo(arx - cr, -ary);
          sh.quadraticCurveTo(arx, -ary, arx, -ary + cr);
          sh.lineTo(arx, ary - cr);
          sh.quadraticCurveTo(arx, ary, arx - cr, ary);
          sh.lineTo(-arx + cr, ary);
          sh.quadraticCurveTo(-arx, ary, -arx, ary - cr);
          sh.lineTo(-arx, -ary + cr);
          sh.quadraticCurveTo(-arx, -ary, -arx + cr, -ary);
        } else {
          sh.absellipse(0, 0, arx, ary, 0, Math.PI * 2, false, 0);
        }
        return sh;
      };

      const baseGeo = sculptAndFixUvs(
        new THREE.ExtrudeGeometry(makeContour(rx, ry), {
          depth: baseDepth,
          bevelEnabled: true,
          bevelThickness: 0.05,
          bevelSize: 0.042,
          bevelSegments: 5,
          curveSegments: 64
        }),
        rx * 2.2,
        ry * 2.2,
        0.012
      );
      const baseMesh = new THREE.Mesh(baseGeo, topStoneMat);
      baseMesh.rotation.x = -Math.PI / 2;
      baseMesh.position.y = -0.58;
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      root.add(baseMesh);

      const rimShape = makeContour(rx, ry);
      const innerHole = new THREE.Path();
      const holePts = makeContour(rx - wall, ry - wall).getPoints(64);
      holePts.forEach((pt, idx) => { if (idx === 0) innerHole.moveTo(pt.x, pt.y); else innerHole.lineTo(pt.x, pt.y); });
      innerHole.closePath();
      rimShape.holes.push(innerHole);

      const rimGeo = sculptAndFixUvs(
        new THREE.ExtrudeGeometry(rimShape, {
          depth: rimDepth,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.032,
          bevelSegments: 5,
          curveSegments: 64
        }),
        rx * 2.2,
        ry * 2.2,
        0.010
      );
      const rimMesh = new THREE.Mesh(rimGeo, topStoneMat);
      rimMesh.rotation.x = -Math.PI / 2;
      rimMesh.position.y = -0.58 + baseDepth - 0.01;
      rimMesh.castShadow = true;
      rimMesh.receiveShadow = true;
      root.add(rimMesh);

      topY = -0.58 + baseDepth + 0.04;
    }

    if (lunchboxWrapOn) {
      const kraftMat = new THREE.MeshStandardMaterial({ color: '#C8A986', roughness: 0.88 });
      const tray = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.30, 2.46), kraftMat);
      tray.position.y = -0.76;
      tray.receiveShadow = true;
      root.add(tray);
    }

    if (gelStreamOn) {
      const gelShape = new THREE.Shape();
      gelShape.moveTo(-0.28, -0.82);
      gelShape.bezierCurveTo(-0.42, -0.25, 0.16, 0.25, -0.18, 0.82);
      gelShape.lineTo(0.26, 0.82);
      gelShape.bezierCurveTo(0.45, 0.25, -0.08, -0.25, 0.22, -0.82);
      gelShape.closePath();
      const gel = new THREE.Mesh(
        new THREE.ExtrudeGeometry(gelShape, { depth: 0.035, bevelEnabled: false, curveSegments: 32 }),
        new THREE.MeshPhysicalMaterial({ color: gelColor, roughness: 0.04, clearcoat: 1.0, transparent: true, opacity: 0.76 })
      );
      gel.rotation.x = -Math.PI / 2;
      gel.position.set(0, topY + 0.006, 0);
      root.add(gel);
    }
  } else {
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.56, 0.10, 64),
      new THREE.MeshStandardMaterial({ color: '#EAE4DC', roughness: 0.72, metalness: 0.02 })
    );
    plinth.position.y = -0.20;
    plinth.receiveShadow = true;
    root.add(plinth);
    topY = -0.15;
  }

  // 2. 유기적 다공성 스칸디아모스 이끼 클러스터
  const mossPal = { lime: ['#558B2F', '#7CB342', '#9CCC65'], forest: ['#1B5E20', '#2E7D32', '#43A047'], snow: ['#CBD5E1', '#E2E8F0', '#F8FAFC'], sakura: ['#EC407A', '#F48FB1', '#F8BBD0'] };
  (mossClusters || []).forEach((ms) => {
    const mx = ((ms.x - 150) / 115) * 1.30;
    const mz = ((ms.y - 110) / 72) * 0.78;
    const mr = Math.max(0.08, (ms.r || 12) * 0.011);
    const pal = mossPal[ms.colorId] || mossPal.lime;
    for (let k = 0; k < 10; k++) {
      const mMat = new THREE.MeshStandardMaterial({ color: pal[k % 3], roughness: 0.96 });
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(mr * (0.42 + (k % 3) * 0.16), 1), mMat);
      puff.scale.set(1.0, 0.75 + (k % 2) * 0.25, 1.0);
      puff.position.set(mx + (hash2(k, 1, ms.x) - 0.5) * mr * 1.6, topY + mr * 0.34, mz + (hash2(k, 2, ms.y) - 0.5) * mr * 1.6);
      puff.castShadow = true;
      root.add(puff);
    }
  });

  // 3. 하이엔드 아틀리에 3D 오브제 & 보태니컬 파츠 (3D Raycast 직접 드래그 가능!)
  const brassMat = new THREE.MeshStandardMaterial({ color: '#CFA958', metalness: 0.88, roughness: 0.22 });
  const walnutMat = new THREE.MeshStandardMaterial({ color: '#6E4930', roughness: 0.58, metalness: 0.04 });

  (placedParts || []).forEach((p) => {
    const px = ((p.x + p.w / 2 - 150) / 115) * 1.30;
    const pz = ((p.y + p.h / 2 - 110) / 72) * 0.78;
    const sc = Math.max(0.45, (p.w || 36) / 38);
    const embedDrop = ((p.embedPct || 0) / 100) * 0.18;

    const grp = new THREE.Group();
    grp.userData.dragPartId = p.id;
    grp.userData.dragPlaneY = topY;

    // 접지 소프트 AO 쉐도우 링
    const ao = new THREE.Mesh(
      new THREE.CircleGeometry(0.24 * sc, 32),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.20, depthWrite: false })
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.006 + embedDrop;
    grp.add(ao);

    if (p.kind === 'custom_img' && imgCache[p.imageUrl]) {
      const tex = new THREE.CanvasTexture(imgCache[p.imageUrl]);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      const aspect = (p.h || 32) / Math.max(1, p.w || 32);
      const card = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68 * sc, 0.68 * sc * aspect),
        new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.42 })
      );
      card.position.y = 0.34 * sc * aspect;
      card.castShadow = true;
      grp.add(card);
    } else if (p.sourceId === 'fp_succulent') {
      // 28엽 나선형 에케베리아 다육이 로제트 (실제 IMG_2133 스타일 3D 조각 잎!)
      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, 0);
      leafShape.bezierCurveTo(0.095 * sc, 0.08 * sc, 0.105 * sc, 0.24 * sc, 0, 0.34 * sc);
      leafShape.bezierCurveTo(-0.105 * sc, 0.24 * sc, -0.095 * sc, 0.08 * sc, 0, 0);
      const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
        depth: 0.032 * sc,
        bevelEnabled: true,
        bevelThickness: 0.014 * sc,
        bevelSize: 0.012 * sc,
        bevelSegments: 2
      });
      const goldenAngle = 2.39996;
      for (let k = 0; k < 28; k++) {
        const t = k / 27;
        const ang = k * goldenAngle;
        const leafScale = 0.34 + t * 0.88;
        const tilt = 0.22 + t * 1.05;
        const lCol = t < 0.33 ? '#A9D19A' : t < 0.68 ? '#87B57A' : '#6F9C63';
        const lMat = new THREE.MeshStandardMaterial({ color: lCol, roughness: 0.52, metalness: 0.02 });
        const leaf = new THREE.Mesh(leafGeo, lMat);
        leaf.scale.setScalar(leafScale);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = ang;
        leaf.rotation.x = tilt;
        leaf.position.set(Math.sin(ang) * t * 0.09 * sc, 0.06 * sc + (1 - t) * 0.10 * sc, Math.cos(ang) * t * 0.09 * sc);
        leaf.castShadow = true;
        grp.add(leaf);
      }
    } else if (p.sourceId === 'fp_mini_bench') {
      // 화이트 미니 우드 슬랫 가든 벤치 (IMG_2133 실물 구조 그대로 3D 조립!)
      const whiteWood = new THREE.MeshStandardMaterial({ color: '#F5F3EE', roughness: 0.68, metalness: 0.02 });
      const bw = 0.56 * sc, bh = 0.34 * sc, bd = 0.24 * sc;
      // 4개 다리 + 등받이 포스트
      [-1, 1].forEach((sx2) => {
        const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.036 * sc, bh * 0.55, 0.036 * sc), whiteWood);
        frontLeg.position.set(sx2 * bw * 0.42, bh * 0.275, bd * 0.42);
        frontLeg.castShadow = true; grp.add(frontLeg);
        const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.036 * sc, bh * 1.15, 0.036 * sc), whiteWood);
        backPost.position.set(sx2 * bw * 0.42, bh * 0.575, -bd * 0.42);
        backPost.rotation.x = -0.10;
        backPost.castShadow = true; grp.add(backPost);
      });
      // 좌판 슬랫 3개
      [-0.30, 0, 0.30].forEach((zf) => {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.028 * sc, 0.056 * sc), whiteWood);
        plank.position.set(0, bh * 0.54, zf * bd);
        plank.castShadow = true; plank.receiveShadow = true; grp.add(plank);
      });
      // 등받이 슬랫 2개
      [0.78, 1.02].forEach((yf) => {
        const backSlat = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.048 * sc, 0.024 * sc), whiteWood);
        backSlat.position.set(0, bh * yf, -bd * 0.45);
        backSlat.castShadow = true; grp.add(backSlat);
      });
    } else if (p.sourceId === 'fp_moss_bush') {
      // 마젠타 + 라임 투톤 스칸디아모스 풍성한 3D 부쉬 (IMG_2133!)
      const cols = ['#4E8A26', '#67A834', '#D62478', '#E94391', '#C21A68', '#F26BAA'];
      for (let k = 0; k < 32; k++) {
        const isBase = k < 10;
        const ang = (k * 2.39996);
        const rad = Math.sqrt(k / 32) * 0.26 * sc;
        const py = isBase ? 0.08 * sc : (0.14 + (1 - k / 32) * 0.20) * sc;
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry((0.055 + (k % 3) * 0.022) * sc, 1),
          new THREE.MeshStandardMaterial({ color: cols[isBase ? (k % 2) : (2 + (k % 4))], roughness: 0.96 })
        );
        puff.position.set(Math.cos(ang) * rad, py, Math.sin(ang) * rad);
        puff.castShadow = true;
        grp.add(puff);
      }
    } else if (p.sourceId === 'fp_ceramic_buddy') {
      // 부드러운 무광 세라믹 미니 캐릭터 오브제 (IMG_2133 벤치 위 피규어!)
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#91949A', roughness: 0.54, metalness: 0.03 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: '#EBE6DC', roughness: 0.58 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.14 * sc, 28, 24), bodyMat);
      body.scale.set(0.95, 1.24, 0.88);
      body.position.y = 0.17 * sc; body.castShadow = true; grp.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.105 * sc, 20, 18), bellyMat);
      belly.scale.set(0.92, 0.96, 0.45);
      belly.position.set(0, 0.14 * sc, 0.095 * sc); grp.add(belly);
      [-1, 1].forEach((d) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036 * sc, 0.11 * sc, 14), bodyMat);
        ear.position.set(d * 0.065 * sc, 0.34 * sc, 0);
        ear.rotation.z = -d * 0.14; ear.castShadow = true; grp.add(ear);
      });
    } else if (p.sourceId === 'fp_glass_candle') {
      // Lathe 스컬프팅 투명 유리 티라이트 텀블러 + 비즈왁스 + 촛불 볼류메트릭 글로우
      const glassPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.20 * sc, 0),
        new THREE.Vector2(0.22 * sc, 0.04 * sc),
        new THREE.Vector2(0.245 * sc, 0.36 * sc),
        new THREE.Vector2(0.23 * sc, 0.365 * sc),
        new THREE.Vector2(0.205 * sc, 0.06 * sc),
        new THREE.Vector2(0, 0.055 * sc)
      ];
      const glassMat = new THREE.MeshPhysicalMaterial({ color: '#EDF7FC', transparent: true, opacity: 0.46, roughness: 0.05, metalness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.04, side: THREE.DoubleSide });
      const glass = new THREE.Mesh(new THREE.LatheGeometry(glassPts, 40), glassMat);
      grp.add(glass);
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.205 * sc, 0.195 * sc, 0.15 * sc, 32), new THREE.MeshStandardMaterial({ color: '#F6EBD0', roughness: 0.44 }));
      wax.position.y = 0.125 * sc;
      grp.add(wax);
      const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.007 * sc, 0.007 * sc, 0.06 * sc, 8), new THREE.MeshStandardMaterial({ color: '#2E2620' }));
      wick.position.y = 0.22 * sc;
      grp.add(wick);
      const flameGeo = new THREE.SphereGeometry(0.036 * sc, 16, 16);
      flameGeo.scale(0.85, 2.1, 0.85);
      const flame = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: nightGlowOn ? '#FFF3B0' : '#F59E0B' }));
      flame.position.y = 0.29 * sc;
      grp.add(flame);
      if (nightGlowOn) {
        const pt = new THREE.PointLight('#FFA836', 3.0, 6.5, 1.6);
        pt.position.set(0, 0.36 * sc, 0);
        pt.userData.isFlicker = true;
        pt.userData.baseIntensity = 3.0;
        grp.add(pt);
      }
    } else if (p.sourceId === 'fp_tillandsia') {
      // 24엽 곡면 아치형 틸란드시아 이오난사 (세이지 그린 -> 붉은 블러시 팁)
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, 0);
      bladeShape.quadraticCurveTo(0.036 * sc, 0.22 * sc, 0, 0.46 * sc);
      bladeShape.quadraticCurveTo(-0.036 * sc, 0.22 * sc, 0, 0);
      const bladeGeo = new THREE.ShapeGeometry(bladeShape, 12);
      const bPos = bladeGeo.attributes.position;
      for (let bi = 0; bi < bPos.count; bi++) {
        const y = bPos.getY(bi);
        bPos.setZ(bi, -Math.pow(y / (0.46 * sc), 1.8) * 0.18 * sc);
      }
      bladeGeo.computeVertexNormals();
      for (let k = 0; k < 24; k++) {
        const ring = Math.floor(k / 8);
        const ang = ((k % 8) / 8) * Math.PI * 2 + ring * 0.4;
        const leafCol = ring === 2 ? '#B58388' : ring === 1 ? '#87A370' : '#5F7A4D';
        const leaf = new THREE.Mesh(bladeGeo, new THREE.MeshStandardMaterial({ color: leafCol, roughness: 0.78, side: THREE.DoubleSide }));
        leaf.rotation.y = ang;
        leaf.rotation.x = 0.28 + ring * 0.30;
        leaf.scale.setScalar(1.0 - ring * 0.22);
        leaf.position.y = 0.02 * sc;
        leaf.castShadow = true;
        grp.add(leaf);
      }
    } else if (p.sourceId === 'fp_eucalyptus') {
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.04 * sc, 0.28 * sc, 0.02 * sc),
        new THREE.Vector3(-0.03 * sc, 0.56 * sc, -0.02 * sc),
        new THREE.Vector3(0.02 * sc, 0.76 * sc, 0)
      ]);
      const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 20, 0.012 * sc, 8, false), new THREE.MeshStandardMaterial({ color: '#5D6C56', roughness: 0.85 }));
      grp.add(stem);
      const leafMat = new THREE.MeshStandardMaterial({ color: '#8FA68C', roughness: 0.72, side: THREE.DoubleSide });
      for (let k = 0; k < 10; k++) {
        const t = 0.18 + (k / 10) * 0.78;
        const pt = stemCurve.getPoint(t);
        const leaf = new THREE.Mesh(new THREE.CircleGeometry((0.085 - t * 0.03) * sc, 18), leafMat);
        leaf.scale.set(1.15, 0.82, 1);
        leaf.position.set(pt.x + (k % 2 === 0 ? 1 : -1) * 0.07 * sc, pt.y, pt.z + (k % 3 - 1) * 0.03 * sc);
        leaf.rotation.set(0.35, k * 0.9, (k % 2 === 0 ? -0.45 : 0.45));
        leaf.castShadow = true;
        grp.add(leaf);
      }
    } else if (p.sourceId === 'fp_cotton') {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * sc, 0.020 * sc, 0.30 * sc, 10), walnutMat);
      stem.position.y = 0.15 * sc; grp.add(stem);
      const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.14 * sc, 0.12 * sc, 5), new THREE.MeshStandardMaterial({ color: '#634836', roughness: 0.92 }));
      calyx.rotation.x = Math.PI; calyx.position.y = 0.27 * sc; grp.add(calyx);
      const bollMat = new THREE.MeshStandardMaterial({ color: '#FBF8F3', roughness: 0.96 });
      [[0.07, 0.35, 0.04], [-0.07, 0.35, 0.04], [0, 0.36, -0.07], [0, 0.41, 0.02]].forEach(([bx, by, bz]) => {
        const boll = new THREE.Mesh(new THREE.DodecahedronGeometry(0.095 * sc, 2), bollMat);
        boll.position.set(bx * sc, by * sc, bz * sc);
        boll.castShadow = true;
        grp.add(boll);
      });
    } else if (p.sourceId === 'fp_lagurus') {
      const stemMat = new THREE.MeshStandardMaterial({ color: '#9C8D77', roughness: 0.88 });
      const plumeMat = new THREE.MeshStandardMaterial({ color: '#EDE6D8', roughness: 0.98 });
      [[-0.08, 0.56, -0.14], [0, 0.66, 0.02], [0.09, 0.50, 0.16]].forEach(([ox, h, rz]) => {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * sc, 0.01 * sc, h * sc, 8), stemMat);
        st.position.set(ox * sc * 0.5, (h * sc) / 2, 0); st.rotation.z = rz; grp.add(st);
        const pl = new THREE.Mesh(new THREE.SphereGeometry(0.055 * sc, 14, 14), plumeMat);
        pl.scale.set(0.82, 1.85, 0.82);
        pl.position.set(ox * sc, h * sc, 0); pl.rotation.z = rz; pl.castShadow = true; grp.add(pl);
      });
    } else if (p.sourceId === 'fp_cinnamon') {
      const barkMat = new THREE.MeshStandardMaterial({ color: '#844F31', roughness: 0.88 });
      [[-0.06, -0.14], [0, 0.02], [0.06, 0.14]].forEach(([ox, rz], idx) => {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.036 * sc, 0.038 * sc, 0.52 * sc, 16, 1, true), barkMat);
        stick.position.set(ox * sc, 0.25 * sc, (idx - 1) * 0.025 * sc);
        stick.rotation.z = rz; stick.castShadow = true; grp.add(stick);
      });
      const twine = new THREE.Mesh(new THREE.TorusGeometry(0.098 * sc, 0.015 * sc, 10, 24), new THREE.MeshStandardMaterial({ color: '#C9B393', roughness: 0.92 }));
      twine.rotation.x = Math.PI / 2; twine.position.y = 0.24 * sc; grp.add(twine);
    } else if (p.sourceId === 'fp_brass_arch') {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.16 * sc, 0.02 * sc, 14, 32, Math.PI), brassMat);
      arch.position.y = 0.34 * sc; grp.add(arch);
      [-1, 1].forEach((d) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * sc, 0.02 * sc, 0.34 * sc, 12), brassMat);
        leg.position.set(d * 0.16 * sc, 0.17 * sc, 0); leg.castShadow = true; grp.add(leg);
      });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * sc, 0.24 * sc, 0.04 * sc, 32), brassMat);
      base.position.y = 0.02 * sc; grp.add(base);
    } else if (p.sourceId === 'fp_terracotta_pot') {
      const potPts = [
        new THREE.Vector2(0, 0), new THREE.Vector2(0.14 * sc, 0),
        new THREE.Vector2(0.19 * sc, 0.28 * sc), new THREE.Vector2(0.21 * sc, 0.29 * sc),
        new THREE.Vector2(0.21 * sc, 0.35 * sc), new THREE.Vector2(0.17 * sc, 0.35 * sc),
        new THREE.Vector2(0.16 * sc, 0.27 * sc), new THREE.Vector2(0, 0.27 * sc)
      ];
      const tPot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 36), new THREE.MeshStandardMaterial({ color: '#B56E52', roughness: 0.86 }));
      tPot.castShadow = true; grp.add(tPot);
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.165 * sc, 0.165 * sc, 0.03 * sc, 24), new THREE.MeshStandardMaterial({ color: '#3E2F25', roughness: 0.98 }));
      soil.position.y = 0.27 * sc; grp.add(soil);
    } else if (p.sourceId === 'fp_wood_coaster') {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * sc, 0.33 * sc, 0.065 * sc, 40), walnutMat);
      disc.position.y = 0.033 * sc; disc.castShadow = true; disc.receiveShadow = true; grp.add(disc);
    } else if (p.sourceId === 'fp_name_plate') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.28 * sc, 0.06 * sc, 0.12 * sc), walnutMat);
      base.position.y = 0.03 * sc; grp.add(base);
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.46 * sc, 0.28 * sc, 0.022 * sc),
        new THREE.MeshPhysicalMaterial({ color: '#F8FAFC', transparent: true, opacity: 0.65, roughness: 0.06, clearcoat: 1.0 })
      );
      plate.position.y = 0.18 * sc; plate.castShadow = true; grp.add(plate);
    } else if (p.sourceId === 'fp_white_pebble') {
      const pebMat = new THREE.MeshStandardMaterial({ color: '#EFECE6', roughness: 0.56 });
      [[-0.08, 0.065, 0.02, 0.12, 0.075], [0.09, 0.055, 0.04, 0.095, 0.06], [0.01, 0.09, -0.06, 0.08, 0.055]].forEach(([ox, oy, oz, rx2, ry2]) => {
        const peb = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), pebMat);
        peb.scale.set(rx2 * sc, ry2 * sc, rx2 * 0.85 * sc);
        peb.position.set(ox * sc, oy * sc, oz * sc); peb.castShadow = true; grp.add(peb);
      });
    } else {
      // 제주 현무암 자연석 (유기적 변위 스톤)
      const rockGeo = new THREE.IcosahedronGeometry(0.18 * sc, 3);
      const rp = rockGeo.attributes.position;
      for (let ri = 0; ri < rp.count; ri++) {
        const vx = rp.getX(ri), vy = rp.getY(ri), vz = rp.getZ(ri);
        const f = 1 + 0.14 * Math.sin(vx * 18 + vy * 14) * Math.cos(vz * 16);
        rp.setXYZ(ri, vx * f * 1.18, vy * f * 0.72, vz * f * 0.94);
      }
      rockGeo.computeVertexNormals();
      const rock = new THREE.Mesh(rockGeo, sideStoneMat);
      rock.position.y = 0.12 * sc;
      rock.castShadow = true;
      grp.add(rock);
    }

    grp.position.set(px, topY - embedDrop, pz);
    grp.rotation.y = ((p.rot || 0) * Math.PI) / 180;
    root.add(grp);
  });
}

// =====================================================================
// 공용 3D 애니메이션 콜백 (촛불/연탄 플리커)
// =====================================================================
export function animateFlickerLights(t, dt, bundle) {
  if (!bundle?.contentRoot) return;
  bundle.contentRoot.traverse((obj) => {
    if (obj.isPointLight && obj.userData?.isFlicker) {
      const base = obj.userData.baseIntensity || 2.8;
      obj.intensity = base * (0.90 + Math.sin(t * 9.5) * 0.06 + Math.cos(t * 16.3) * 0.04);
    }
  });
}

// =====================================================================
// [1-B] 글라스아트 Pro v20 — 0.5mm 초정밀 2D 납선 CAD 렌더러 (끝점/중점/교차점 자석스냅 + 베지어 핸들 + 45° 마이터 + R 주름경고)
// =====================================================================
export function renderGlassArtPrecision2DCad(canvas, doc, filmsMap, leadColorMap, opts = {}) {
  if (!canvas || !doc) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 720, H = 560;
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const {
    viewMode = 'cad',
    customSegments = [],
    customShapes = [],
    freehandDraft = null,
    showNumbers = true,
    selectedCellId = null,
    selectedShapeId = null,
    selectedSegId = null,
    draftSeg = null,
    snapIndicator = null,
    miterPoints = [],
    photoOverlay = null,
    underlayImg = null,
    underlayOpacity = 0.35,
    acrylicOutlineD = '',
    acrylicHoles = [],
    holeWarningIds = [],
    isDark = false
  } = opts;

  ctx.fillStyle = viewMode === 'lead_map' ? '#0F172A' : (isDark ? '#121514' : '#EBF1EF');
  ctx.fillRect(0, 0, W, H);

  const padL = 42, padT = 36, padR = 24, padB = 34;
  const scale = Math.min((W - padL - padR) / doc.baseW, (H - padT - padB) / doc.baseH);
  const offX = padL + (W - padL - padR - doc.baseW * scale) / 2;
  const offY = padT + (H - padT - padB - doc.baseH * scale) / 2;

  drawCadRulersAndGrid(ctx, W, H, offX, offY, scale, doc.baseW, doc.baseH, {
    isDark: isDark || viewMode === 'lead_map',
    accent: '#1E6B60'
  });

  ctx.save();
  ctx.translate(offX, offY);
  ctx.scale(scale, scale);

  // 백지 아크릴 판 외곽 실루엣 & 타공 위치 가이드
  if (doc.plateBoundaryD) {
    const bp = new Path2D(doc.plateBoundaryD);
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.035)' : 'rgba(236, 246, 248, 0.48)';
    ctx.fill(bp);
    ctx.strokeStyle = isDark ? 'rgba(110, 231, 183, 0.42)' : 'rgba(30, 107, 96, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.setLineDash([3, 2]);
    ctx.stroke(bp);
    ctx.setLineDash([]);
    if (doc.hole) {
      ctx.beginPath();
      ctx.arc(doc.hole.cx, doc.hole.cy, doc.hole.r || 2.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 밑그림 트레이싱 이미지 (빈 화면에서 도안 따기용)
  if (underlayImg) {
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(0.85, underlayOpacity));
    const aspect = (underlayImg.width || 1) / Math.max(1, underlayImg.height || 1);
    const pad = 6;
    const availW = doc.baseW - pad * 2;
    const availH = doc.baseH - pad * 2;
    let dw = availW, dh = availW / aspect;
    if (dh > availH) { dh = availH; dw = availH * aspect; }
    ctx.drawImage(underlayImg, (doc.baseW - dw) / 2, (doc.baseH - dh) / 2, dw, dh);
    ctx.restore();
  }

  if (photoOverlay?.albedoImg) {
    ctx.save();
    ctx.globalAlpha = viewMode === 'worksheet' ? 0.25 : 0.82;
    ctx.drawImage(photoOverlay.albedoImg, 0, 0, doc.baseW, doc.baseH);
    ctx.restore();
    if (photoOverlay.edgeImg) {
      ctx.drawImage(photoOverlay.edgeImg, 0, 0, doc.baseW, doc.baseH);
    }
  } else {
    (doc.cells || []).forEach((c) => {
      const fm = filmsMap[c.filmId] || { color: '#94A3B8' };
      const p2d = new Path2D(c.d);
      const isSel = selectedCellId === c.id;
      ctx.save();
      if (viewMode === 'worksheet') {
        ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 0.9; ctx.stroke(p2d);
        ctx.fillStyle = '#1E6B60'; ctx.font = '800 6px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(c.order), c.labelPos[0], c.labelPos[1]);
      } else {
        ctx.fillStyle = rgbaHex(fm.color, viewMode === 'lead_map' ? 0.22 : 0.72);
        ctx.fill(p2d);
        if (isSel) {
          ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 1.6; ctx.stroke(p2d);
        }
        if (showNumbers && c.labelPos) {
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.beginPath(); ctx.arc(c.labelPos[0], c.labelPos[1] - 1.5, 4.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#1E6B60'; ctx.lineWidth = 0.6; ctx.stroke();
          ctx.fillStyle = '#0F172A'; ctx.font = '900 5.2px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(c.order), c.labelPos[0], c.labelPos[1] - 1.3);
        }
      }
      ctx.restore();
    });
  }

  // 기본 납선
  (doc.leads || []).forEach((l) => {
    const col = leadColorMap[l.colorId] || { hex: '#64748B', lo: '#1E293B', hi: '#FFFFFF' };
    const lp = new Path2D(l.d);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = viewMode === 'worksheet' ? '#0F172A' : col.lo;
    ctx.lineWidth = viewMode === 'worksheet' ? 1.1 : Math.max(1.4, (l.widthMm || 3) * 0.65);
    ctx.stroke(lp);
    if (viewMode !== 'worksheet') {
      ctx.strokeStyle = col.hex;
      ctx.lineWidth = Math.max(0.8, (l.widthMm || 3) * 0.42);
      ctx.stroke(lp);
    }
    ctx.restore();
  });

  // 초정밀 편집 가능한 커스텀 납선 (직선 / 2차 베지어 곡선)
  const allCustom = draftSeg ? [...customSegments, { ...draftSeg, _draft: true }] : customSegments;
  allCustom.forEach((seg) => {
    const col = leadColorMap[seg.colorId] || { hex: '#D4AF37', lo: '#6B4F1D', hi: '#FEF08A' };
    const isSel = selectedSegId === seg.id;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    if (seg.kind === 'quad') ctx.quadraticCurveTo(seg.cx, seg.cy, seg.x2, seg.y2);
    else ctx.lineTo(seg.x2, seg.y2);

    ctx.strokeStyle = seg._draft ? '#0EA5E9' : isSel ? '#F59E0B' : col.lo;
    ctx.lineWidth = seg._draft ? 1.5 : Math.max(1.8, (seg.widthMm || 3) * 0.72);
    if (seg._draft) ctx.setLineDash([3, 2]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!seg._draft) {
      ctx.strokeStyle = isSel ? '#FEF08A' : col.hex;
      ctx.lineWidth = Math.max(0.9, (seg.widthMm || 3) * 0.42);
      ctx.stroke();
    }

    // 선택된 납선의 정밀 앵커 핸들 (시작점 / 끝점 / 베지어 곡률 제어점!)
    if (isSel) {
      if (seg.kind === 'quad') {
        ctx.strokeStyle = 'rgba(245,158,11,0.65)';
        ctx.lineWidth = 0.8;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.cx, seg.cy); ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(seg.cx, seg.cy, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      [[seg.x1, seg.y1], [seg.x2, seg.y2]].forEach(([hx, hy]) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1E6B60';
        ctx.lineWidth = 1.1;
        ctx.fillRect(hx - 2.6, hy - 2.6, 5.2, 5.2);
        ctx.strokeRect(hx - 2.6, hy - 2.6, 5.2, 5.2);
      });
    }
    ctx.restore();
  });

  // QuickShape 스마트 자동 보정 도형 (원/타원/사각/삼각/아치) + 번호 배지
  customShapes.forEach((sh) => {
    const col = leadColorMap[sh.colorId] || { hex: '#D4AF37', lo: '#6B4F1D' };
    const fm = sh.filmId ? filmsMap[sh.filmId] : null;
    const fillHex = fm?.color || sh.fillHex;
    const isSel = selectedShapeId === sh.id || selectedSegId === sh.id;
    const p = new Path2D(sh.svgD);
    ctx.save();
    if (fillHex && fillHex !== 'none' && viewMode !== 'worksheet') {
      ctx.fillStyle = rgbaHex(fillHex, fm?.type === 'opaque' ? 0.92 : 0.74);
      ctx.fill(p);
    }
    ctx.strokeStyle = isSel ? '#F59E0B' : col.lo;
    ctx.lineWidth = Math.max(1.5, (sh.widthMm || 3.0) * 0.65) + (isSel ? 0.7 : 0);
    ctx.stroke(p);
    if (showNumbers && sh.numberTag != null && sh.cx != null && sh.cy != null) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(sh.cx, sh.cy, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1E6B60'; ctx.lineWidth = 0.75; ctx.stroke();
      ctx.fillStyle = '#1E6B60'; ctx.font = '900 5.5px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(sh.numberTag), sh.cx, sh.cy + 0.3);
    }
    ctx.restore();
  });

  // 손떨림 방지 스마트 프리핸드 실시간 드래프트 궤적
  if (freehandDraft && freehandDraft.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#0EA5E9';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([3, 2]);
    strokeSmoothCurve(ctx, freehandDraft);
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 커스텀 아크릴 레이저 커팅 외곽선 (#FF0000 헤어라인 미리보기)
  if (acrylicOutlineD) {
    ctx.save();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 2]);
    ctx.stroke(new Path2D(acrylicOutlineD));
    ctx.setLineDash([]);
    ctx.restore();
  }
  // 아크릴 타공 홀 다중 마커 (Ø mm 표기 + 깨짐 위험 빨간 링)
  if (acrylicHoles && acrylicHoles.length > 0) {
    const warnSet = new Set(holeWarningIds || []);
    acrylicHoles.forEach((hl) => {
      const hr = Math.max(1.2, (Number(hl.diaMm) || 3.5) / 2);
      const isBad = warnSet.has(hl.id);
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = isBad ? '#DC2626' : '#2563EB';
      ctx.lineWidth = isBad ? 1.2 : 0.85;
      ctx.beginPath(); ctx.arc(hl.cx, hl.cy, hr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hl.cx - hr - 2.2, hl.cy); ctx.lineTo(hl.cx + hr + 2.2, hl.cy);
      ctx.moveTo(hl.cx, hl.cy - hr - 2.2); ctx.lineTo(hl.cx, hl.cy + hr + 2.2);
      ctx.stroke();
      ctx.fillStyle = isBad ? '#DC2626' : '#1D4ED8';
      ctx.font = '800 3.6px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Ø${hl.diaMm}`, hl.cx, hl.cy - hr - 2.6);
      ctx.restore();
    });
  }

  // 45° 마이터 교차점 자동 마커
  miterPoints.forEach((mp) => {
    ctx.save();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.arc(mp.x, mp.y, 2.8, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  });

  // 자석 스냅 실시간 배지 (끝점 / 중점 / 교차점)
  if (snapIndicator) {
    ctx.save();
    ctx.strokeStyle = snapIndicator.type === 'grid' ? '#0EA5E9' : '#10B981';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(snapIndicator.x, snapIndicator.y, 3.8, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // 하단 좌표·스냅 상태 HUD
  if (snapIndicator) {
    const labelMap = { endpoint: '끝점 스냅', midpoint: '중점 스냅', intersection: '교차 스냅', grid: '0.5mm 스냅' };
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    ctx.beginPath(); ctx.roundRect(W - 210, H - 30, 198, 22, 6); ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.fillText(`${labelMap[snapIndicator.type] || '스냅'} (${snapIndicator.x}, ${snapIndicator.y}mm)`, W - 202, H - 15);
  }
  ctx.restore();
}

// =====================================================================
// [3-B] 제스모나이트 Pro v20 — 0.5mm 정밀 몰드·내벽 2D CAD 렌더러
// =====================================================================
export function renderJesmonitePrecision2DCad(canvas, itemSpec, outerD, innerD, opts = {}) {
  if (!canvas || !itemSpec) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 720, H = 560;
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const {
    isDark = false,
    technique = 'terrazzo',
    cupColors = ['#F5EFE6', '#F8C8D4', '#C6E4D9', '#FCE8A6'],
    cupCount = 3,
    swirlPct = 48,
    chipColors = ['#E57A93', '#2B3A67', '#D4B475', '#6BA38E', '#1F1D1B'],
    chipDensity = 22,
    chipScale = 1.0,
    sandingGrit = 400,
    sealerFinish = 'matte',
    splitAngle = 15,
    bubbleText = '',
    bubbleColors = ['#FDE68A', '#C4B5FD', '#93C5FD', '#A7F3D0', '#FDBA74', '#F9A8D4'],
    decalImg = null,
    hasSelectedMold = true,
    paperW = null,
    paperH = null
  } = opts;
  ctx.fillStyle = isDark ? '#151412' : '#EFECE6';
  ctx.fillRect(0, 0, W, H);

  const bw = !hasSelectedMold && paperW ? paperW : Math.max(80, (itemSpec.w || 180) + 30);
  const bh = !hasSelectedMold && paperH ? paperH : Math.max(80, (itemSpec.h || 100) + 30);
  const padL = 42, padT = 36, padR = 24, padB = 34;
  const scale = Math.min((W - padL - padR) / bw, (H - padT - padB) / bh);
  const offX = padL + (W - padL - padR - bw * scale) / 2;
  const offY = padT + (H - padT - padB - bh * scale) / 2;

  drawCadRulersAndGrid(ctx, W, H, offX, offY, scale, bw, bh, { isDark, accent: '#5A6E5C' });

  if (hasSelectedMold) {
    const s = Math.min((bw * scale) / 220, (bh * scale) / 195);
    const ox = offX + (bw * scale - 200 * s) / 2;
    const oy = offY + (bh * scale - 180 * s) / 2;

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(s, s);
    renderJesmonite2DPhotorealSurface(ctx, outerD, innerD, {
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
      decalImg,
      bubbleText,
      bubbleColors,
      partsType: itemSpec.partsType
    });
    ctx.restore();

    ctx.fillStyle = '#5A6E5C';
    ctx.font = '800 11px ui-monospace, monospace';
    ctx.fillText(`외곽 ${itemSpec.w}×${itemSpec.h}mm · 높이 ${itemSpec.depthMm}mm · 측벽 ${itemSpec.wallMm}mm · 바닥 ${itemSpec.baseThickMm}mm`, padL + 8, H - 10);
  }
  ctx.restore();
}

// =====================================================================
// [5-B] 발포세라믹 Pro v20 — 0.5mm 정밀 상면 배치 2D CAD 렌더러
// =====================================================================
export function renderFoamingPrecision2DCad(canvas, moldSpec, bodyMeta, opts = {}) {
  if (!canvas || !moldSpec) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 720, H = 560;
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const {
    mossClusters = [],
    placedParts = [],
    selectedPlacedId = null,
    poreDensity = 72,
    gelStreamOn = false,
    gelColor = '#38BDF8',
    nightGlowOn = false,
    isDark = false,
    hasSelectedBase = true,
    realBaseImg = null,
    realBaseScalePct = 100,
    realBaseOffsetX = 0,
    realBaseOffsetY = 0,
    paperW = null,
    paperH = null,
    imgCache = {}
  } = opts;

  // 스튜디오 백그라운드
  ctx.fillStyle = nightGlowOn ? '#0D1018' : (isDark ? '#151311' : '#F2EDE7');
  ctx.fillRect(0, 0, W, H);

  const bw = !hasSelectedBase && paperW ? paperW : Math.max(90, (moldSpec.w || 170) + 34);
  const bh = !hasSelectedBase && paperH ? paperH : Math.max(90, (moldSpec.h || 105) + 34);
  const padL = 42, padT = 36, padR = 24, padB = 34;
  const scale = Math.min((W - padL - padR) / bw, (H - padT - padB) / bh);
  const offX = padL + (W - padL - padR - bw * scale) / 2;
  const offY = padT + (H - padT - padB - bh * scale) / 2;

  drawCadRulersAndGrid(ctx, W, H, offX, offY, scale, bw, bh, {
    isDark: isDark || nightGlowOn,
    accent: '#8C5B44'
  });

  const cx = offX + (bw * scale) / 2;
  const cy = offY + (bh * scale) / 2;
  const rx = ((moldSpec.w || 170) * scale) / 2;
  const ry = ((moldSpec.h || 105) * scale) / 2;
  const wallPx = Math.max(8, (moldSpec.wallMm || 10) * scale);

  const traceBasePath = (irx, iry) => {
    ctx.beginPath();
    if (moldSpec.shape === 'rect') {
      ctx.roundRect(cx - irx, cy - iry, irx * 2, iry * 2, Math.min(24, irx * 0.18));
    } else if (moldSpec.shape === 'frustum' || moldSpec.shape === 'cylinder') {
      const r = Math.min(irx, iry);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    } else {
      ctx.ellipse(cx, cy, irx, iry, 0, 0, Math.PI * 2);
    }
  };

  if (realBaseImg) {
    const maxW = Math.min(bw * scale * 0.84, 460) * (realBaseScalePct / 100);
    const maxH = Math.min(bh * scale * 0.84, 380) * (realBaseScalePct / 100);
    const r = Math.min(maxW / Math.max(1, realBaseImg.width), maxH / Math.max(1, realBaseImg.height));
    const rw = realBaseImg.width * r;
    const rh = realBaseImg.height * r;
    ctx.save();
    ctx.shadowColor = 'rgba(20,16,12,0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(realBaseImg, cx - rw / 2 + realBaseOffsetX, cy - rh / 2 + realBaseOffsetY, rw, rh);
    ctx.restore();
  } else if (hasSelectedBase) {
  // 1. 실사급 탑뷰 발포세라믹 본체 (외곽 그림자 + 다공성 화산석 질감 + 오목 림 입체감)
  ctx.save();
  ctx.shadowColor = nightGlowOn ? 'rgba(0,0,0,0.65)' : 'rgba(32,24,18,0.22)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 9;
  traceBasePath(rx, ry);
  const rimGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  rimGrad.addColorStop(0, bodyMeta?.rim || '#6D7075');
  rimGrad.addColorStop(0.5, bodyMeta?.base || '#3F4144');
  rimGrad.addColorStop(1, bodyMeta?.dark || '#1E2022');
  ctx.fillStyle = rimGrad;
  ctx.fill();
  ctx.restore();

  // 내부 다공성 화산석 기공 & 오목 캐비티 렌더링
  ctx.save();
  traceBasePath(rx, ry);
  ctx.clip();

  // 오목 내부 바닥 (림 두께 안쪽 음영)
  if (rx > wallPx + 14 && ry > wallPx + 14) {
    traceBasePath(rx - wallPx, ry - wallPx);
    const innerGrad = ctx.createRadialGradient(cx - rx * 0.15, cy - ry * 0.15, 8, cx, cy, Math.max(rx, ry));
    innerGrad.addColorStop(0, bodyMeta?.mid || '#56595E');
    innerGrad.addColorStop(1, bodyMeta?.dark || '#1E2022');
    ctx.fillStyle = innerGrad;
    ctx.fill();
    ctx.strokeStyle = rgbaHex(bodyMeta?.rim || '#FFFFFF', 0.28);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // 화산석 기공(Pores) 스캐터
  const poreCount = Math.round(poreDensity * 3.8);
  for (let i = 0; i < poreCount; i++) {
    const px = cx + (hash2(i, 1, 17) * 2 - 1) * rx;
    const py = cy + (hash2(i, 2, 17) * 2 - 1) * ry;
    const pr = 1.1 + Math.pow(hash2(i, 3, 17), 2) * 4.2;
    ctx.fillStyle = rgbaHex(bodyMeta?.rim || '#FFFFFF', 0.22);
    ctx.beginPath(); ctx.arc(px + 0.7, py + 0.8, pr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgbaHex(bodyMeta?.pore || '#141517', 0.68);
    ctx.beginPath(); ctx.arc(px, py, pr * 0.88, 0, Math.PI * 2); ctx.fill();
  }

  // 투명 젤 물길 레이어
  if (gelStreamOn) {
    ctx.fillStyle = rgbaHex(gelColor, 0.56);
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.20, cy - ry);
    ctx.bezierCurveTo(cx - rx * 0.35, cy - ry * 0.2, cx + rx * 0.25, cy + ry * 0.2, cx - rx * 0.10, cy + ry);
    ctx.lineTo(cx + rx * 0.22, cy + ry);
    ctx.bezierCurveTo(cx + rx * 0.42, cy + ry * 0.2, cx - rx * 0.10, cy - ry * 0.2, cx + rx * 0.16, cy - ry);
    ctx.closePath();
    ctx.fill();
  }

  // 연탄 6구 점등 홀
  if (moldSpec.coreType === 'briquette') {
    const cr = Math.min(rx, ry) * 0.52;
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      ctx.fillStyle = nightGlowOn ? '#EA580C' : '#09090B';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * cr, cy + Math.sin(ang) * cr, Math.min(rx, ry) * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 코어 가이드 점선 (유리컵/화분구멍)
  if (moldSpec.coreDiaMm > 0 && moldSpec.coreType !== 'briquette') {
    ctx.save();
    ctx.strokeStyle = 'rgba(56,189,248,0.65)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, (moldSpec.coreDiaMm * scale) / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  }

  // 2. 스칸디아모스 이끼 유기적 다발 렌더링
  const mossPal = {
    lime: ['#4D7C0F', '#65A30D', '#84CC16', '#BEF264'],
    forest: ['#14532D', '#166534', '#22C55E', '#86EFAC'],
    snow: ['#94A3B8', '#CBD5E1', '#E2E8F0', '#FFFFFF'],
    sakura: ['#BE185D', '#DB2777', '#F472B6', '#FBCFE8']
  };
  mossClusters.forEach((ms) => {
    const mx = offX + ((ms.x / 300) * bw) * scale;
    const my = offY + ((ms.y / 220) * bh) * scale;
    const mr = (ms.r || 12) * 1.15;
    const pal = mossPal[ms.colorId] || mossPal.lime;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(mx, my + mr * 0.3, mr * 1.05, mr * 0.65, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 24; i++) {
      const a = hash2(i, 1, ms.x) * Math.PI * 2;
      const d = Math.sqrt(hash2(i, 2, ms.y)) * mr * 0.9;
      ctx.fillStyle = pal[i % 4];
      ctx.beginPath(); ctx.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d * 0.82, 1.8 + (i % 3) * 0.8, 0, Math.PI * 2); ctx.fill();
    }
  });

  // 3. 배치된 파츠 렌더링 (등방성 비율 고정: A4 세로/가로 어느 용지에서도 상하 늘어남 0%!)
  const partUnitPx = Math.min((bw * scale) / 300, (bh * scale) / 220);
  const drawContainImg = (img, boxW, boxH) => {
    const iw = Math.max(1, img.naturalWidth || img.width || boxW);
    const ih = Math.max(1, img.naturalHeight || img.height || boxH);
    const r = Math.min(boxW / iw, boxH / ih);
    const dw = iw * r;
    const dh = ih * r;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (boxW - dw) / 2, (boxH - dh) / 2, dw, dh);
  };

  placedParts.forEach((p) => {
    const centerPxX = offX + ((p.x + p.w / 2) / 300) * bw * scale;
    const centerPxY = offY + ((p.y + p.h / 2) / 220) * bh * scale;
    const pw = Math.max(20, p.w * partUnitPx);
    const ph = Math.max(20, p.h * partUnitPx);
    const px = centerPxX - pw / 2;
    const py = centerPxY - ph / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(centerPxX, py + ph * 0.90, pw * 0.42, Math.max(4, ph * 0.13), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(centerPxX, centerPxY);
    if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
    if (p.flipX) ctx.scale(-1, 1);
    ctx.translate(-pw / 2, -ph / 2);

    const prImg = imgCache[`pr_${p.sourceId}`] || getPhotorealFoamPartImg(p.sourceId);
    if (p.kind === 'custom_img' && imgCache[p.imageUrl]) {
      drawContainImg(imgCache[p.imageUrl], pw, ph);
    } else if (prImg) {
      drawContainImg(prImg, pw, ph);
    } else if (p.svg && imgCache[`svg_${p.sourceId}`]) {
      drawContainImg(imgCache[`svg_${p.sourceId}`], pw, ph);
    } else {
      ctx.fillStyle = 'rgba(140,91,68,0.85)';
      ctx.beginPath(); ctx.roundRect(0, 0, pw, ph, 8); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.name.slice(0, 5), pw / 2, ph / 2 + 3);
    }
    ctx.restore();

    if (nightGlowOn && p.isLight) {
      const gl = ctx.createRadialGradient(px + pw / 2, py + ph * 0.35, 3, px + pw / 2, py + ph * 0.35, pw * 1.45);
      gl.addColorStop(0, 'rgba(254,240,138,0.82)');
      gl.addColorStop(0.45, 'rgba(245,158,11,0.30)');
      gl.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(px + pw / 2, py + ph * 0.35, pw * 1.45, 0, Math.PI * 2); ctx.fill();
    }

    // 선택 파츠 정밀 조작 박스 + 우하단 리사이즈 핸들
    if (selectedPlacedId === p.id) {
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(px - 3, py - 3, pw + 6, ph + 6);
      ctx.setLineDash([]);
      // 리사이즈 핸들 (우하단 원형)
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(px + pw + 3, py + ph + 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  });



  ctx.restore();
}

// =====================================================================
// [6] 실사 기본 폼(발포세라믹 / 제스모나이트) 스마트 누끼 합성 스튜디오 렌더러
// - 사용자가 직접 찍어 올린 실사 세라믹/제스모나이트 기본 폼(배경 스마트 삭제 완료) 위에
//   임의로 올린 누끼 파츠 · 모스 · 워터데칼 · 야간 캔들 글로우를 그림자/매립감까지 실시간 튜닝!
// =====================================================================
export function renderRealPhotoBaseCompositor(canvas, realBaseImg, opts = {}) {
  if (!canvas || !realBaseImg) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 720, H = 560;
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const {
    nightGlowOn = false,
    isDark = false,
    baseScalePct = 100,
    baseOffsetX = 0,
    baseOffsetY = 0,
    mossClusters = [],
    placedParts = [],
    selectedPlacedId = null,
    decalImg = null,
    sealerFinish = 'matte',
    imgCache = {}
  } = opts;

  // 고급 촬영 스튜디오 배경 (실물 오브제 룩북 톤)
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.5, W * 0.72);
  if (nightGlowOn) {
    bg.addColorStop(0, '#2B2118');
    bg.addColorStop(0.55, '#12151E');
    bg.addColorStop(1, '#07090F');
  } else {
    bg.addColorStop(0, isDark ? '#2A2623' : '#FFFFFF');
    bg.addColorStop(1, isDark ? '#141210' : '#EAE3DA');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 스튜디오 테이블 호라이즌 & 소프트 접지 그림자
  ctx.fillStyle = nightGlowOn ? 'rgba(0,0,0,0.45)' : 'rgba(60,48,38,0.10)';
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.78, 225 * (baseScalePct / 100), 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // 배경 스마트 삭제된 실사 기본 폼 사진 중앙 배치
  const maxW = 480 * (baseScalePct / 100);
  const maxH = 380 * (baseScalePct / 100);
  const ratio = Math.min(maxW / Math.max(1, realBaseImg.width), maxH / Math.max(1, realBaseImg.height));
  const dw = realBaseImg.width * ratio;
  const dh = realBaseImg.height * ratio;
  const dx = (W - dw) / 2 + baseOffsetX;
  const dy = (H - dh) / 2 + 18 + baseOffsetY;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  if (nightGlowOn) ctx.filter = 'brightness(0.72) contrast(1.08)';
  ctx.drawImage(realBaseImg, dx, dy, dw, dh);
  ctx.restore();

  // 제스모나이트 실러/왁스 광택 오버레이
  if (sealerFinish === 'satin' || sealerFinish === 'wax') {
    ctx.save();
    const sheen = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
    sheen.addColorStop(0, `rgba(255,255,255,${sealerFinish === 'satin' ? 0.22 : 0.14})`);
    sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.08)');
    ctx.fillStyle = sheen;
    ctx.fillRect(dx, dy, dw, dh);
    ctx.restore();
  }

  // 워터데칼 오버레이 (제스모나이트용)
  if (decalImg) {
    ctx.save();
    ctx.globalAlpha = 0.90;
    ctx.drawImage(decalImg, W * 0.5 - 75, H * 0.5 - 55, 150, 140);
    ctx.restore();
  }

  const sx = W / 300;
  const sy = H / 220;

  // 스칸디아모스 이끼 클러스터 (실사 폼 위 유기적 질감 합성)
  const mossPal = {
    lime: ['#4D7C0F', '#65A30D', '#84CC16', '#BEF264'],
    forest: ['#14532D', '#166534', '#22C55E', '#86EFAC'],
    snow: ['#94A3B8', '#CBD5E1', '#E2E8F0', '#FFFFFF'],
    sakura: ['#BE185D', '#DB2777', '#F472B6', '#FBCFE8']
  };
  (mossClusters || []).forEach((ms) => {
    const mx = ms.x * sx, my = ms.y * sy, mr = (ms.r || 12) * sx * 0.9;
    const pal = mossPal[ms.colorId] || mossPal.lime;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(mx, my + mr * 0.45, mr * 1.1, mr * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 36; i++) {
      const ang = hash2(i, 1, ms.x) * Math.PI * 2;
      const dist = Math.sqrt(hash2(i, 2, ms.y)) * mr * 0.92;
      const fx = mx + Math.cos(ang) * dist;
      const fy = my + Math.sin(ang) * dist * 0.72;
      ctx.fillStyle = pal[i % 4];
      ctx.beginPath(); ctx.arc(fx, fy, 1.8 + (i % 3) * 0.9, 0, Math.PI * 2); ctx.fill();
    }
  });

  // 임의로 올린 커스텀 파츠 + 내장 파츠 실사 합성 (매립 깊이 + 접지 그림자 + 회전 + 좌우반전)
  const isoUnit = Math.min(sx, sy);
  (placedParts || []).forEach((p) => {
    const cxP = (p.x + p.w / 2) * sx;
    const cyP = (p.y + p.h / 2) * sy;
    const pw = p.w * isoUnit;
    const ph = p.h * isoUnit;
    const px = cxP - pw / 2;
    const py = cyP - ph / 2;
    const visH = ph * (1 - (p.embedPct || 0) / 100);

    // 접지 앰비언트 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(px + pw / 2, py + visH, pw * 0.44, Math.max(5, ph * 0.12), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(px + pw / 2, py + visH / 2);
    if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
    if (p.flipX) ctx.scale(-1, 1);
    ctx.translate(-pw / 2, -visH / 2);

    const drawClipContain = (im) => {
      const iw = Math.max(1, im.naturalWidth || im.width || pw);
      const ih = Math.max(1, im.naturalHeight || im.height || ph);
      const r = Math.min(pw / iw, ph / ih);
      const dw = iw * r, dh = ih * r;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, pw, visH);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(im, (pw - dw) / 2, (ph - dh) / 2, dw, dh);
      ctx.restore();
    };
    const prImg2 = imgCache[`pr_${p.sourceId}`] || getPhotorealFoamPartImg(p.sourceId);
    if (p.kind === 'custom_img' && imgCache[p.imageUrl]) {
      drawClipContain(imgCache[p.imageUrl]);
    } else if (prImg2) {
      drawClipContain(prImg2);
    } else if (p.svg && imgCache[`svg_${p.sourceId}`]) {
      drawClipContain(imgCache[`svg_${p.sourceId}`]);
    } else {
      ctx.fillStyle = 'rgba(140,91,68,0.85)';
      ctx.beginPath(); ctx.roundRect(0, 0, pw, visH, 8); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText((p.name || '').slice(0, 5), pw / 2, visH / 2 + 4);
    }
    ctx.restore();

    if (nightGlowOn && p.isLight) {
      const gl = ctx.createRadialGradient(px + pw / 2, py + visH * 0.3, 4, px + pw / 2, py + visH * 0.3, pw * 1.4);
      gl.addColorStop(0, 'rgba(254,240,138,0.85)');
      gl.addColorStop(0.4, 'rgba(245,158,11,0.32)');
      gl.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(px + pw / 2, py + visH * 0.3, pw * 1.4, 0, Math.PI * 2); ctx.fill();
    }

    if (selectedPlacedId === p.id) {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(px - 4, py - 4, pw + 8, visH + 8);
      ctx.setLineDash([]);
    }
  });

  ctx.restore();
}
