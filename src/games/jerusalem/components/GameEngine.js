// src/games/jerusalem/components/GameEngine.js
// AD 30 예루살렘 2.5D 아이소메트릭 디오라마 엔진 (Canvas2D 60fps · 실측 지형 + 자유배치 + AI PNG 자동 교체 로더)
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTycoonStore, MAP_SIZE, getZoneIdAt } from '../core/store';
import { BUILDINGS, getZoneMeta } from '../data/buildings';

const TILE_W = 84;
const TILE_H = 42;
const ELEV_PX = 16;

const SEASON_LABELS = [
  { name: '유월절', sub: '대순례 · 조세↑', color: '#D97706' },
  { name: '오순절', sub: '초실절 · 곡물↑', color: '#15803D' },
  { name: '초막절', sub: '수장절 · 기름/포도↑', color: '#B45309' },
  { name: '수전절', sub: '빛의 절기 · 신앙↑', color: '#4338CA' }
];

const WALKER_THOUGHTS = {
  jesus: {
    name: '예수 그리스도',
    thoughts: [
      '수고하고 무거운 짐 진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라.',
      '나는 생명의 떡이니 내게 오는 자는 결코 주리지 아니할 터이요.',
      '누구든지 목마르거든 내게로 와서 마시라.'
    ]
  },
  disciple: {
    name: '열두 제자 · 말씀 전달자',
    thoughts: [
      '타분 화덕에서 갓 구운 보리떡과 갈릴리 염장 생선을 이웃과 나누고 있습니다.',
      '실로암 못의 맑은 생명수가 아치 수로를 타고 온 다윗성에 흐르고 있습니다.',
      '안식일이 다가오니 회당에 모여 토라 두루마리를 펼 준비를 해야겠습니다.'
    ]
  },
  merchant: {
    name: '다마스커스 대상 상인',
    thoughts: [
      '감람산 기름틀에서 짠 순수 올리브유를 토기 암포라에 담아 왔습니다.',
      '티로포에온 장터는 유월절 순례객들로 발 디딜 틈이 없군요!',
      '갈릴리 막달라에서 가져온 염장 생선이 날개 돋친 듯 팔립니다.'
    ]
  },
  pilgrim: {
    name: '절기 순례객',
    thoughts: [
      '먼 길에서 예루살렘 성전산의 흰 대리석과 황금빛을 보니 눈물이 납니다.',
      '미크베 수조에서 정결례를 마치고 성전 뜰로 올라가는 길입니다.',
      '다락방 숙소와 따뜻한 무교병을 넉넉히 베풀어 주어 평안합니다.'
    ]
  }
};

// =====================================================================
// 외부 호환용 지형 유틸 (기존 import 유지)
// =====================================================================
export const getNaturalTerrainType = (r, c) => {
  const z = getZoneIdAt(r, c);
  if (z === 'siloam_water') return 'water';
  if (z === 'temple_mount') return 'zion_plateau';
  const hash = (r * 31 + c * 17) % 19;
  if (z === 'kidron_olives') return hash % 3 === 0 ? 'olive_tree' : 'meadow';
  if (hash === 0) return 'olive_tree';
  if (hash === 1) return 'palm_tree';
  if (hash === 2) return 'cypress_tree';
  if (hash === 3) return 'desert_rock';
  return 'sand';
};

export const getTileElevation3D = (r, c) => {
  const z = getZoneMeta(getZoneIdAt(r, c));
  return z.elevation;
};

export const gridToWorld3D = (r, c, w = 1, h = 1, elev = 0) => [
  (c + (w - 1) / 2 - (MAP_SIZE - 1) / 2) * 2,
  elev * 0.5,
  (r + (h - 1) / 2 - (MAP_SIZE - 1) / 2) * 2
];

// =====================================================================
// AI 프리렌더 아이소메트릭 PNG 스프라이트 자동 로더
// public/assets/jerusalem/buildings/{key}.png 에 이미지를 넣으면 자동 적용!
// =====================================================================
const SPRITE_KEYS = [
  'house_1', 'house_2', 'house_3', 'house_4', 'house_5',
  'temple', 'synagogue', 'beatitudes', 'gethsemane', 'golgotha',
  'wheat_farm', 'fishery', 'olive_grove', 'vineyard', 'granary', 'caravan',
  'bread_market', 'fish_market', 'sacrifice_market', 'money_changer',
  'well', 'fountain', 'aqueduct', 'wall', 'gate', 'tower'
];

function useSpriteAtlas() {
  const atlasRef = useRef({});
  const [, forceTick] = useState(0);

  useEffect(() => {
    let alive = true;
    SPRITE_KEYS.forEach((key) => {
      if (atlasRef.current[key] !== undefined) return;
      atlasRef.current[key] = null;
      const img = new Image();
      img.onload = () => {
        if (!alive) return;
        atlasRef.current[key] = img;
        forceTick((v) => v + 1);
      };
      img.onerror = () => {
        atlasRef.current[key] = false;
      };
      img.src = `/assets/jerusalem/buildings/${key}.png`;
    });
    return () => { alive = false; };
  }, []);

  return atlasRef;
}

// =====================================================================
// 아이소메트릭 좌표 투영 & 역투영
// =====================================================================
const isoProject = (r, c, elev = 0) => {
  const x = (c - r) * (TILE_W / 2);
  const y = (c + r) * (TILE_H / 2) - elev * ELEV_PX;
  return { x, y };
};

const screenToGrid = (sx, sy, cam, canvasW, canvasH) => {
  const wx = (sx - canvasW / 2) / cam.zoom + cam.x;
  const wy = (sy - canvasH / 2) / cam.zoom + cam.y;

  // 고도(2, 1, 0)를 높은 층부터 역검사하여 고지대 클릭 정밀도 확보
  for (let tryElev = 2; tryElev >= 0; tryElev--) {
    const adjY = wy + tryElev * ELEV_PX;
    const c = Math.floor((wx / (TILE_W / 2) + adjY / (TILE_H / 2)) / 2);
    const r = Math.floor((adjY / (TILE_H / 2) - wx / (TILE_W / 2)) / 2);
    if (r >= 0 && r < MAP_SIZE && c >= 0 && c < MAP_SIZE) {
      const realElev = Math.max(0, getZoneMeta(getZoneIdAt(r, c)).elevation);
      if (realElev === tryElev) {
        return { r, c };
      }
    }
  }
  const c0 = Math.floor((wx / (TILE_W / 2) + wy / (TILE_H / 2)) / 2);
  const r0 = Math.floor((wy / (TILE_H / 2) - wx / (TILE_W / 2)) / 2);
  if (r0 >= 0 && r0 < MAP_SIZE && c0 >= 0 && c0 < MAP_SIZE) return { r: r0, c: c0 };
  return null;
};

// =====================================================================
// 2.5D 아이소메트릭 기본 도형 그리기 헬퍼 (중동 석회암 셰이딩)
// =====================================================================
function drawDiamond(ctx, cx, cy, w, h, fill, stroke = null, lw = 1) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function drawIsoPrism(ctx, cx, cy, w, h, height, topCol, leftCol, rightCol, strokeCol = null) {
  const hw = w / 2;
  const hh = h / 2;

  // 좌측면 (햇빛 받는 밝은 면)
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx, cy + hh - height);
  ctx.lineTo(cx - hw, cy - height);
  ctx.closePath();
  ctx.fillStyle = leftCol;
  ctx.fill();
  if (strokeCol) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // 우측면 (따뜻한 그림자 면)
  ctx.beginPath();
  ctx.moveTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx, cy + hh - height);
  ctx.lineTo(cx + hw, cy - height);
  ctx.closePath();
  ctx.fillStyle = rightCol;
  ctx.fill();
  if (strokeCol) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // 상단 평지붕 면
  drawDiamond(ctx, cx, cy - height, w, h, topCol, strokeCol, 0.7);
}

function drawDome(ctx, cx, cy, rx, ry, baseCol, hiCol) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry * 0.45, 0, 0, Math.PI * 2);
  ctx.fillStyle = baseCol;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, rx, Math.PI, 0, false);
  ctx.closePath();
  const grad = ctx.createRadialGradient(cx - rx * 0.3, cy - rx * 0.45, rx * 0.1, cx, cy, rx * 1.1);
  grad.addColorStop(0, hiCol);
  grad.addColorStop(1, baseCol);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

function drawWarmGlow(ctx, x, y, radius, alpha = 0.55) {
  const grad = ctx.createRadialGradient(x, y, 1, x, y, radius);
  grad.addColorStop(0, `rgba(255, 224, 130, ${alpha})`);
  grad.addColorStop(0.5, `rgba(245, 158, 11, ${alpha * 0.45})`);
  grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawNaturalTree(ctx, cx, cy, type, timeSec) {
  const sway = Math.sin(timeSec * 1.8 + cx * 0.05) * 1.6;
  ctx.save();
  // 바닥 그림자
  ctx.fillStyle = 'rgba(42, 28, 14, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + 5, cy + 2, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (type === 'palm_tree') {
    ctx.strokeStyle = '#6B4423';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + 3, cy - 13, cx + sway, cy - 26);
    ctx.stroke();

    const tx = cx + sway;
    const ty = cy - 26;
    [-2.4, -1.5, -0.6, 0.3, 1.2, 2.2].forEach((ang, i) => {
      ctx.strokeStyle = i % 2 === 0 ? '#4D7C0F' : '#65A30D';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(
        tx + Math.cos(ang) * 9,
        ty + Math.sin(ang) * 4 - 4,
        tx + Math.cos(ang) * 15,
        ty + Math.sin(ang) * 6 + 3
      );
      ctx.stroke();
    });
  } else if (type === 'cypress_tree') {
    ctx.fillStyle = '#4A2E14';
    ctx.fillRect(cx - 1.5, cy - 7, 3, 7);
    ctx.fillStyle = '#25422B';
    ctx.beginPath();
    ctx.ellipse(cx + sway * 0.4, cy - 19, 6.5, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#365E3D';
    ctx.beginPath();
    ctx.ellipse(cx - 1.5 + sway * 0.4, cy - 20, 3.8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'desert_rock') {
    ctx.fillStyle = '#A89B87';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 2);
    ctx.lineTo(cx - 5, cy - 8);
    ctx.lineTo(cx + 4, cy - 10);
    ctx.lineTo(cx + 11, cy + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#857764';
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 9);
    ctx.lineTo(cx + 11, cy + 1);
    ctx.lineTo(cx + 1, cy + 4);
    ctx.closePath();
    ctx.fill();
  } else {
    // 지중해 은빛 올리브 고목
    ctx.strokeStyle = '#5B3E24';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 1, cy - 10);
    ctx.stroke();

    const puffs = [
      [-6, -14, 7.5, '#6B8246'],
      [5, -13, 7, '#586E38'],
      [0, -18, 8.5, '#7D9654'],
      [-2, -20, 5.5, '#96AE6B']
    ];
    puffs.forEach(([ox, oy, rad, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx + ox + sway * 0.35, cy + oy, rad, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

// =====================================================================
// AD 30 중동 석회암 2.5D 프로시저럴 건물 렌더러 (AI PNG 없을 시 자동 렌더링)
// =====================================================================
function drawProceduralBuilding(ctx, cell, cx, cy, isLitNight, timeSec) {
  const { type, level = 1, w = 1, h = 1 } = cell;
  const fw = w * TILE_W * 0.86;
  const fh = h * TILE_H * 0.86;

  // 바닥 드롭 섀도우
  ctx.fillStyle = 'rgba(40, 26, 12, 0.22)';
  drawDiamond(ctx, cx + 6, cy + 4, fw * 0.96, fh * 0.96, 'rgba(40, 26, 12, 0.20)');

  // 1) 5단계 유대 가옥 (평지붕 · 백색 돔 · 중정)
  if (type === 'house') {
    if (level === 1) {
      // 베두인 검은 염소털 장막
      drawDiamond(ctx, cx, cy, 46, 23, '#9E7855');
      ctx.fillStyle = '#4A3222';
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy + 2);
      ctx.lineTo(cx, cy - 22);
      ctx.lineTo(cx + 20, cy + 2);
      ctx.lineTo(cx, cy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#332116';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 22);
      ctx.lineTo(cx + 20, cy + 2);
      ctx.lineTo(cx, cy + 10);
      ctx.closePath();
      ctx.fill();
      // 모닥불
      if (isLitNight) drawWarmGlow(ctx, cx + 14, cy + 6, 18, 0.7);
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(cx + 14, cy + 6, 3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (level === 2) {
      // 갈릴리 흙벽돌 평지붕집 + 돌출 서까래 + 항아리
      drawIsoPrism(ctx, cx, cy, 56, 28, 22, '#DFC39B', '#D4B082', '#AE875B', '#8C6842');
      // 옥상 낮은 난간
      drawDiamond(ctx, cx, cy - 22, 46, 23, '#C7A172');
      // 어두운 아치 문
      ctx.fillStyle = '#3B2314';
      ctx.beginPath();
      ctx.roundRect(cx - 16, cy - 8, 7, 11, [4, 4, 0, 0]);
      ctx.fill();
      if (isLitNight) {
        drawWarmGlow(ctx, cx + 11, cy - 9, 14, 0.65);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(cx + 9, cy - 11, 4, 4);
      }
      return;
    }

    if (level === 3) {
      // 예루살렘 석회암 평지붕 테라스 가옥 + 외벽 돌계단 + 옥상 차양
      drawIsoPrism(ctx, cx, cy, 62, 31, 29, '#F3E7D3', '#E8D8BC', '#C4AF8D', '#A38C6B');
      drawDiamond(ctx, cx, cy - 29, 50, 25, '#DFCBB0');
      // 옥상 천막 차양
      drawIsoPrism(ctx, cx - 8, cy - 31, 24, 12, 10, '#B84A2C', 'rgba(120,60,30,0.45)', 'rgba(90,40,20,0.45)');
      // 아치형 창문 2개
      const winCol = isLitNight ? '#FDE047' : '#4A3628';
      ctx.fillStyle = winCol;
      ctx.fillRect(cx - 18, cy - 16, 5, 7);
      ctx.fillRect(cx + 12, cy - 16, 5, 7);
      if (isLitNight) {
        drawWarmGlow(ctx, cx - 15, cy - 13, 15, 0.6);
        drawWarmGlow(ctx, cx + 14, cy - 13, 15, 0.6);
      }
      return;
    }

    if (level === 4) {
      // 시온산 2층 중정 돔 저택 (백색 반구형 돔 + 아치 회랑)
      drawIsoPrism(ctx, cx, cy, 68, 34, 34, '#F7EFE0', '#EFE2CB', '#CBB898', '#A69070');
      drawIsoPrism(ctx, cx - 6, cy - 34, 40, 20, 14, '#FAF4E8', '#EFE2CB', '#CBB898', '#A69070');
      drawDome(ctx, cx - 6, cy - 48, 12, 12, '#D8C7AE', '#FFFDF8');
      // 중정 녹음
      ctx.fillStyle = '#5D7A3A';
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 32, 6, 0, Math.PI * 2);
      ctx.fill();
      if (isLitNight) {
        drawWarmGlow(ctx, cx - 16, cy - 18, 18, 0.7);
        drawWarmGlow(ctx, cx + 14, cy - 18, 18, 0.7);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(cx - 18, cy - 20, 5, 8);
        ctx.fillRect(cx + 12, cy - 20, 5, 8);
      }
      return;
    }

    // Tier 5: 상부 도시 대제사장 대리석 중정 궁정 (순백 대리석 + 황금 테두리 + 쌍둥이 백색 돔)
    drawIsoPrism(ctx, cx, cy, 74, 37, 40, '#FFFFFF', '#F3EDE2', '#D5C9B6', '#B3A189');
    drawIsoPrism(ctx, cx, cy - 40, 50, 25, 16, '#FFFDF9', '#F4EFE6', '#D5C9B6', '#C2A878');
    drawDome(ctx, cx - 10, cy - 56, 12, 12, '#E5D3B3', '#FFFFFF');
    drawDome(ctx, cx + 11, cy - 55, 9, 9, '#F59E0B', '#FEF08A');
    // 전면 대리석 기둥 3개
    [-16, -8, 0].forEach((ox) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx + ox - 8, cy - 24, 3, 22);
    });
    if (isLitNight) {
      drawWarmGlow(ctx, cx, cy - 26, 28, 0.78);
    }
    return;
  }

  // 2) 헤롯 제2성전 (3x3 초대형 복합체: 솔로몬 행각 + 번제단 연기 + 백색·황금 헤이칼 성소)
  if (type === 'temple') {
    // 2단 백색 석회암 성전 기단
    drawIsoPrism(ctx, cx, cy, fw, fh, 16, '#F7F0E2', '#EFE5D1', '#CDBCA2', '#A89272');
    // 외곽 열주 회랑(솔로몬의 행각)
    drawIsoPrism(ctx, cx, cy - 16, fw * 0.94, fh * 0.94, 14, '#E8DAC2', '#F5EFE4', '#D2C2A8', '#B39F82');
    drawDiamond(ctx, cx, cy - 30, fw * 0.78, fh * 0.78, '#FBF7EE', '#D8C5A5', 1);

    // 중앙 헤이칼(성소 본관 — 순백 대리석 + 황금 띠 + 황금 대문)
    drawIsoPrism(ctx, cx - 8, cy - 32, 92, 46, 74, '#FFFDF8', '#FFFFFF', '#E2D6C3', '#C4AE88');
    // 상단 순금 코니스
    drawIsoPrism(ctx, cx - 8, cy - 106, 98, 49, 9, '#FDE047', '#F59E0B', '#B45309', '#92400E');
    // 황금 성소 정문(니카노르 문)
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.roundRect(cx + 8, cy - 66, 16, 30, [8, 8, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 놋번제단 & 피어오르는 향 연기
    drawIsoPrism(ctx, cx + 38, cy - 20, 32, 16, 14, '#92400E', '#78350F', '#451A03');
    const flameR = 5 + Math.sin(timeSec * 8) * 1.4;
    drawWarmGlow(ctx, cx + 38, cy - 38, isLitNight ? 42 : 24, isLitNight ? 0.85 : 0.55);
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(cx + 38, cy - 37, flameR, 0, Math.PI * 2);
    ctx.fill();

    // 향 연기 파티클 3개
    for (let i = 0; i < 3; i++) {
      const p = (timeSec * 0.45 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(255, 250, 240, ${(1 - p) * 0.55})`;
      ctx.beginPath();
      ctx.arc(cx + 38 + Math.sin(timeSec * 2 + i) * 6, cy - 42 - p * 38, 4 + p * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isLitNight) {
      drawWarmGlow(ctx, cx + 16, cy - 52, 46, 0.72);
    }
    return;
  }

  // 3) 유대 보리밭 & 나귀 맷돌 (NO European windmill!)
  if (type === 'wheat_farm') {
    drawDiamond(ctx, cx, cy, fw, fh, '#CFA254', '#A67C35', 1);
    // 계단식 황금 보리 이랑
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = i % 2 === 0 ? '#EAB308' : '#CA8A04';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 46 + i * 7, cy - 8 + i * 4);
      ctx.lineTo(cx + 12 + i * 7, cy - 32 + i * 4);
      ctx.stroke();
    }
    // 석조 연자맷돌 + 회전하는 목재 막대와 나귀
    drawIsoPrism(ctx, cx + 22, cy + 4, 28, 14, 10, '#D6C8B2', '#B8A890', '#8F7E68');
    const ang = timeSec * 1.4;
    const armX = cx + 22 + Math.cos(ang) * 16;
    const armY = cy - 4 + Math.sin(ang) * 8;
    ctx.strokeStyle = '#5C381E';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy - 6);
    ctx.lineTo(armX, armY);
    ctx.stroke();
    ctx.fillStyle = '#78716C';
    ctx.beginPath();
    ctx.arc(armX, armY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // 4) 타분 화덕 빵 장터 & 어물전 & 제물 장터 & 카라반사라이
  if (['bread_market', 'fish_market', 'sacrifice_market', 'caravan', 'fishery'].includes(type)) {
    const stripe =
      type === 'bread_market' ? '#C2410C' :
      type === 'fish_market' || type === 'fishery' ? '#0E7490' :
      type === 'sacrifice_market' ? '#7E22CE' : '#92400E';

    drawDiamond(ctx, cx, cy, fw, fh, '#E9DBC2', '#BFA886', 1);
    // 뒤쪽 석조 상점 벽체
    drawIsoPrism(ctx, cx - 12, cy - 12, fw * 0.56, fh * 0.56, 26, '#F4E9D6', '#E8D8BC', '#C7B293', '#A38C6B');
    // 중동 줄무늬 천막 차양 2동
    drawIsoPrism(ctx, cx + 18, cy + 8, 42, 21, 18, stripe, 'rgba(92,56,30,0.45)', 'rgba(60,36,18,0.45)');
    drawDiamond(ctx, cx + 18, cy - 10, 42, 21, stripe, '#FFFBEB', 1.2);
    if (type === 'bread_market') {
      // 타분(Tabun) 진흙 돔 화덕 + 연기
      drawDome(ctx, cx - 22, cy + 12, 11, 11, '#A45A2A', '#D97706');
      const p = (timeSec * 0.6) % 1;
      ctx.fillStyle = `rgba(255, 248, 235, ${(1 - p) * 0.6})`;
      ctx.beginPath();
      ctx.arc(cx - 22, cy - 2 - p * 18, 3 + p * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isLitNight) drawWarmGlow(ctx, cx + 10, cy - 4, 28, 0.72);
    return;
  }

  // 5) 감람산 올리브원 & 기름틀 / 포도원 / 겟세마네
  if (['olive_grove', 'vineyard', 'gethsemane'].includes(type)) {
    drawDiamond(ctx, cx, cy, fw, fh, type === 'vineyard' ? '#A7B673' : '#B9BA7D', '#8C8E56', 1);
    if (type === 'vineyard') {
      // 돌담 + 포도 시렁 + 암반 포도즙틀
      drawIsoPrism(ctx, cx - 22, cy - 10, 26, 13, 12, '#7E22CE', '#B8A890', '#8E7D68');
      [-12, 6, 24].forEach((ox) => {
        ctx.strokeStyle = '#5C381E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + ox - 16, cy + 8);
        ctx.lineTo(cx + ox + 16, cy - 8);
        ctx.stroke();
        ctx.fillStyle = '#4D7C0F';
        ctx.beginPath();
        ctx.arc(cx + ox, cy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7E22CE';
        ctx.beginPath();
        ctx.arc(cx + ox + 2, cy + 2, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // 석조 올리브 기름틀 + 올리브 고목 4그루
      drawIsoPrism(ctx, cx - 18, cy - 6, 24, 12, 10, '#D6C5AF', '#B5A38C', '#8F7C65');
      [[-24, 10], [18, -10], [4, 14], [24, 6]].forEach(([ox, oy]) => {
        drawNaturalTree(ctx, cx + ox, cy + oy, 'olive_tree', timeSec);
      });
    }
    return;
  }

  // 6) 미크베 정결례 수조(fountain) & 석조 저수조(well)
  if (type === 'fountain' || type === 'well') {
    const isLarge = type === 'fountain';
    drawIsoPrism(ctx, cx, cy, fw * 0.9, fh * 0.9, isLarge ? 12 : 9, '#F3E9D8', '#E2D2B8', '#BEA98A', '#9A8466');
    const shimmer = Math.sin(timeSec * 3.5) * 0.12 + 0.85;
    drawDiamond(ctx, cx, cy - (isLarge ? 12 : 9), fw * 0.62, fh * 0.62, `rgba(24, 138, 162, ${shimmer})`, '#E0F2FE', 1);
    if (isLarge) {
      // 정결 수조 분할 계단선
      ctx.strokeStyle = '#F3E9D8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 12);
      ctx.lineTo(cx + 12, cy - 12);
      ctx.stroke();
      drawNaturalTree(ctx, cx - 34, cy - 6, 'cypress_tree', timeSec);
      drawNaturalTree(ctx, cx + 34, cy - 6, 'cypress_tree', timeSec);
    }
    return;
  }

  // 7) 유대 백색 회당 & 마가의 다락방(beatitudes)
  if (type === 'synagogue' || type === 'beatitudes') {
    drawIsoPrism(ctx, cx, cy, fw * 0.88, fh * 0.88, 38, '#FAF5EC', '#FFFFFF', '#DDD0BC', '#B5A184');
    if (type === 'synagogue') {
      drawDome(ctx, cx, cy - 38, 18, 16, '#E2D5C1', '#FFFFFF');
      [-22, -10, 2, 14].forEach((ox) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx + ox, cy - 28, 3.5, 24);
      });
    } else {
      // 마가의 다락방: 2층 넓은 회랑 + 외부 돌계단 + 황금 촛불
      drawIsoPrism(ctx, cx, cy - 38, fw * 0.68, fh * 0.68, 16, '#F5EBD6', '#EFE0C6', '#CBB592', '#A8906D');
      drawDome(ctx, cx + 10, cy - 54, 11, 11, '#D97706', '#FDE68A');
    }
    if (isLitNight) drawWarmGlow(ctx, cx, cy - 24, 34, 0.78);
    return;
  }

  // 8) 골고다 언덕 & 빈 무덤
  if (type === 'golgotha') {
    // 채석장 석회암 바위 언덕
    drawIsoPrism(ctx, cx, cy, fw * 0.92, fh * 0.92, 24, '#B9A994', '#9A8A75', '#756654', '#574B3D');
    drawIsoPrism(ctx, cx - 8, cy - 24, fw * 0.56, fh * 0.56, 16, '#C9B9A3', '#A6957F', '#7F6F5B');
    // 세 십자가
    [[-18, -36, 20], [-6, -42, 28], [6, -35, 19]].forEach(([ox, oy, ch]) => {
      ctx.strokeStyle = '#4A2C16';
      ctx.lineWidth = ch > 22 ? 3.2 : 2.3;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy);
      ctx.lineTo(cx + ox, cy + oy - ch);
      ctx.moveTo(cx + ox - ch * 0.32, cy + oy - ch * 0.7);
      ctx.lineTo(cx + ox + ch * 0.32, cy + oy - ch * 0.7);
      ctx.stroke();
    });
    // 우측 아래 굴림돌 빈 무덤
    ctx.fillStyle = '#29221C';
    ctx.beginPath();
    ctx.arc(cx + 26, cy - 8, 6.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#D6C8B2';
    ctx.beginPath();
    ctx.arc(cx + 34, cy - 5, 6, 0, Math.PI * 2);
    ctx.fill();
    if (isLitNight) drawWarmGlow(ctx, cx - 6, cy - 58, 36, 0.65);
    return;
  }

  // 9) 토기 저장고(granary) — 점토 돔 사일로 3기
  if (type === 'granary') {
    drawDiamond(ctx, cx, cy, fw, fh, '#DFCBB0', '#B59B76', 1);
    [[-20, -6, 16], [14, -10, 15], [0, 10, 14]].forEach(([ox, oy, rad]) => {
      drawIsoPrism(ctx, cx + ox, cy + oy, rad * 1.9, rad * 0.95, 22, '#D4AC7A', '#C89B65', '#9C7345');
      drawDome(ctx, cx + ox, cy + oy - 22, rad * 0.85, rad * 0.85, '#B47B44', '#E8C698');
    });
    return;
  }

  // 10) 실로암 아치 수로(aqueduct)
  if (type === 'aqueduct') {
    drawIsoPrism(ctx, cx, cy, 62, 31, 30, '#38BDF8', '#EFE2CB', '#C7B496', '#9E896B');
    // 아치 구멍 표현
    ctx.fillStyle = '#5E4B35';
    ctx.beginPath();
    ctx.arc(cx - 14, cy - 4, 7, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 14, cy - 4, 7, Math.PI, 0);
    ctx.fill();
    return;
  }

  // 11) 성벽(wall) · 성문(gate) · 안토니아 망대(tower) · 환전소(money_changer)
  if (type === 'tower') {
    drawIsoPrism(ctx, cx, cy, 52, 26, 56, '#EFE4CE', '#E2D3B8', '#B8A586', '#8E7A5D');
    drawIsoPrism(ctx, cx, cy - 56, 58, 29, 8, '#F6EDE0', '#D9C8AA', '#AD9A7B', '#8E7A5D');
    if (isLitNight) drawWarmGlow(ctx, cx, cy - 66, 28, 0.8);
    return;
  }

  if (type === 'gate') {
    drawIsoPrism(ctx, cx, cy, fw * 0.94, fh * 0.94, 42, '#EFE4CE', '#E2D3B8', '#B8A586', '#8E7A5D');
    ctx.fillStyle = '#3B2818';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 14, Math.PI, 0);
    ctx.fill();
    if (isLitNight) drawWarmGlow(ctx, cx, cy - 12, 26, 0.72);
    return;
  }

  if (type === 'money_changer') {
    drawIsoPrism(ctx, cx, cy, 52, 26, 20, '#1E3A8A', '#EFE2CB', '#C8B494', '#9A8466');
    drawDiamond(ctx, cx, cy - 20, 54, 27, '#1D4ED8', '#FACC15', 1.4);
    if (isLitNight) drawWarmGlow(ctx, cx, cy - 10, 18, 0.65);
    return;
  }

  // 기본: 헤롯식 석회암 성벽
  drawIsoPrism(ctx, cx, cy, fw * 0.9, fh * 0.9, 28, '#E8DAC2', '#DFCFB4', '#B5A182', '#8C785A');
}

// =====================================================================
// 메인 컴포넌트: AD 30 예루살렘 2.5D 하이브리드 디오라마 엔진
// =====================================================================
export default function GameEngine({
  overlayMode = 'normal',
  timeOfDay = 'day',
  floatingEvents = [],
  harvestBubbles = [],
  onHarvestBubbleClick,
  onWalkerClick
}) {
  const {
    grid,
    walkers,
    selectedTool,
    buildAt,
    demolishAt,
    setInspectedTile,
    dayOfWeek,
    isSabbath,
    sabbathBlessing,
    seasonIdx,
    pilgrims,
    pilgrimCapacity,
    activeDilemma,
    resolveDilemma
  } = useTycoonStore();

  const canvasRef = useRef(null);
  const spriteAtlasRef = useSpriteAtlas();

  const camRef = useRef({ x: 0, y: 270, zoom: 1.0 });
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
    pinchDist: null,
    pinchZoom: 1
  });
  const walkerInterpRef = useRef({});
  const dustEffectsRef = useRef([]);
  const [hoverCoord, setHoverCoord] = useState(null);
  const [paintMode, setPaintMode] = useState(false);

  const isLinearTool = ['road', 'wall', 'aqueduct', 'plaza'].includes(selectedTool);

  // 기존 미니맵 / 줌 버튼 호환 브릿지
  useEffect(() => {
    window.tycoonViewport = {
      scale: {
        get x() {
          return camRef.current.zoom;
        },
        set: (nextScale) => {
          camRef.current.zoom = Math.max(0.45, Math.min(2.1, nextScale));
        }
      },
      moveCenter: (worldX, worldY) => {
        camRef.current.x = Math.max(-680, Math.min(680, worldX));
        camRef.current.y = Math.max(-80, Math.min(680, worldY));
      }
    };
    return () => {
      delete window.tycoonViewport;
    };
  }, []);

  const spawnBuildDust = useCallback((r, c) => {
    const elev = Math.max(0, getZoneMeta(getZoneIdAt(r, c)).elevation);
    const pt = isoProject(r, c, elev);
    dustEffectsRef.current.push({ x: pt.x, y: pt.y, startedAt: performance.now() });
  }, []);

  const handleTileAction = useCallback(
    (r, c) => {
      const clicked = grid[r]?.[c];

      // 1) 수확 버블 클릭 우선 판정
      const hitBubble = (harvestBubbles || []).find((b) => Math.abs(b.r - r) <= 1 && Math.abs(b.c - c) <= 1);
      if (hitBubble && selectedTool === 'inspect' && onHarvestBubbleClick) {
        onHarvestBubbleClick(hitBubble);
        return;
      }

      // 2) 보행자(Walker) 클릭 판정 (조회 모드일 때)
      if (selectedTool === 'inspect' && onWalkerClick) {
        const hitWalker = (walkers || []).find((w, idx) => {
          const interp = walkerInterpRef.current[w.id || idx] || { r: w.r, c: w.c };
          return Math.hypot(interp.r - r, interp.c - c) < 0.85;
        });
        if (hitWalker) {
          const pool = WALKER_THOUGHTS[hitWalker.type] || WALKER_THOUGHTS.pilgrim;
          const thought = pool.thoughts[Math.floor(Math.random() * pool.thoughts.length)];
          onWalkerClick({ type: hitWalker.type, name: pool.name, thought });
          return;
        }
      }

      if (selectedTool === 'inspect') {
        if (clicked) {
          const rootR = clicked.isRoot ? r : clicked.rootR;
          const rootC = clicked.isRoot ? c : clicked.rootC;
          const rootCell = grid[rootR]?.[rootC];
          if (rootCell) setInspectedTile({ ...rootCell, r: rootR, c: rootC });
        }
        return;
      }

      if (selectedTool === 'demolish') {
        demolishAt(r, c);
        spawnBuildDust(r, c);
        return;
      }

      const bMeta = BUILDINGS[selectedTool];
      if (bMeta) {
        const built = buildAt(r, c, bMeta);
        if (built) {
          spawnBuildDust(r, c);
        } else if (clicked) {
          const rootR = clicked.isRoot ? r : clicked.rootR;
          const rootC = clicked.isRoot ? c : clicked.rootC;
          const rootCell = grid[rootR]?.[rootC];
          if (rootCell) setInspectedTile({ ...rootCell, r: rootR, c: rootC });
        }
      }
    },
    [grid, walkers, selectedTool, harvestBubbles, buildAt, demolishAt, setInspectedTile, onHarvestBubbleClick, onWalkerClick, spawnBuildDust]
  );

  // =====================================================================
  // 메인 60fps 2.5D 아이소메트릭 렌더링 루프
  // =====================================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId = 0;

    const renderFrame = (nowMs) => {
      const timeSec = nowMs * 0.001;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(300, Math.floor(rect.width));
      const ch = Math.max(300, Math.floor(rect.height));

      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isLitNight = timeOfDay === 'night' || isSabbath;
      const isSunset = timeOfDay === 'sunset' && !isLitNight;

      // 1) 유대 산지 하늘 & 지평선 배경 (바다 제거 -> 따뜻한 예루살렘 구릉 분위기)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
      if (isLitNight) {
        bgGrad.addColorStop(0, '#0C1222');
        bgGrad.addColorStop(1, '#1B2236');
      } else if (isSunset) {
        bgGrad.addColorStop(0, '#4A1D12');
        bgGrad.addColorStop(0.55, '#9A4A28');
        bgGrad.addColorStop(1, '#D99357');
      } else {
        bgGrad.addColorStop(0, '#D8CCB4');
        bgGrad.addColorStop(0.5, '#CBB896');
        bgGrad.addColorStop(1, '#B39B74');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, ch);

      const cam = camRef.current;
      ctx.save();
      ctx.translate(cw / 2, ch / 2);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      // 2) 디오라마 대지 암반 받침(Sculpted Judean Plateau Base)
      const baseCenter = isoProject((MAP_SIZE - 1) / 2, (MAP_SIZE - 1) / 2, 0);
      drawIsoPrism(
        ctx,
        baseCenter.x,
        baseCenter.y + 38,
        MAP_SIZE * TILE_W + 40,
        MAP_SIZE * TILE_H + 20,
        36,
        '#C4AE88',
        '#9A8361',
        '#7A6547',
        '#635036'
      );

      // 3) 16x16 지형 타일 · 고도 절벽(통곡의 벽 석재층) · 도로 · 실로암 못
      for (let sum = 0; sum <= (MAP_SIZE - 1) * 2; sum++) {
        for (let r = 0; r < MAP_SIZE; r++) {
          const c = sum - r;
          if (c < 0 || c >= MAP_SIZE) continue;

          const zoneId = getZoneIdAt(r, c);
          const zoneMeta = getZoneMeta(zoneId);
          const elev = Math.max(0, zoneMeta.elevation);
          const pt = isoProject(r, c, elev);
          const cell = grid[r]?.[c];

          // 고도 절벽 측면 렌더링 (성전산은 헤롯식 마름돌 석축)
          if (elev > 0) {
            const cliffH = elev * ELEV_PX;
            const leftCol = zoneId === 'temple_mount' ? '#DFCBB0' : '#BFA886';
            const rightCol = zoneId === 'temple_mount' ? '#BCA382' : '#9E8766';
            drawIsoPrism(ctx, pt.x, pt.y + cliffH, TILE_W, TILE_H, cliffH, zoneMeta.groundColor, leftCol, rightCol);
            // 헤롯 성전산 마름돌 줄눈
            if (zoneId === 'temple_mount') {
              ctx.strokeStyle = 'rgba(120, 92, 58, 0.35)';
              ctx.lineWidth = 0.8;
              for (let s = 1; s <= 2; s++) {
                const yy = pt.y + s * 10;
                ctx.beginPath();
                ctx.moveTo(pt.x - TILE_W / 2, yy);
                ctx.lineTo(pt.x, yy + TILE_H / 2);
                ctx.lineTo(pt.x + TILE_W / 2, yy);
                ctx.stroke();
              }
            }
          }

          // 기본 지형 다이아몬드
          if (zoneId === 'siloam_water') {
            const shimmer = 0.85 + Math.sin(timeSec * 3 + r + c) * 0.1;
            drawDiamond(ctx, pt.x, pt.y + 4, TILE_W, TILE_H, `rgba(38, 138, 156, ${shimmer})`, '#B8D8DE', 0.9);
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pt.x - 14 + Math.sin(timeSec * 2 + c) * 3, pt.y + 4);
            ctx.lineTo(pt.x + 12 + Math.sin(timeSec * 2 + c) * 3, pt.y + 4);
            ctx.stroke();
          } else {
            const checker = (r + c) % 2 === 0 ? 0 : -5;
            drawDiamond(ctx, pt.x, pt.y, TILE_W, TILE_H, zoneMeta.groundColor, 'rgba(92, 70, 42, 0.14)', 0.7);
            if (checker < 0) {
              drawDiamond(ctx, pt.x, pt.y, TILE_W, TILE_H, 'rgba(60, 40, 18, 0.035)');
            }
          }

          // 헤롯 제2성전 권장 랜드마크 슬롯 (r:2..4, c:10..12) 황금 윤곽 표시
          if (r >= 2 && r <= 4 && c >= 10 && c <= 12 && !cell) {
            drawDiamond(ctx, pt.x, pt.y, TILE_W - 4, TILE_H - 2, 'rgba(217, 119, 6, 0.12)', 'rgba(217, 119, 6, 0.5)', 1);
          }

          // 도로 & 성전 뜰 광장 렌더링
          if (cell?.type === 'road' || cell?.type === 'plaza') {
            drawDiamond(
              ctx,
              pt.x,
              pt.y - 1,
              TILE_W * (cell.type === 'plaza' ? 0.95 : 0.78),
              TILE_H * (cell.type === 'plaza' ? 0.95 : 0.78),
              cell.type === 'plaza' ? '#F3EAE0' : '#B9A68B',
              '#8E7A60',
              0.8
            );
            if (cell.type === 'plaza') {
              drawDiamond(ctx, pt.x, pt.y - 1, TILE_W * 0.52, TILE_H * 0.52, null, '#C9A25B', 1.2);
            }
          }

          // 비어있는 타일의 자연 식생 (올리브·야자·사이프러스·석회암)
          if (!cell && zoneId !== 'siloam_water' && !(r >= 2 && r <= 4 && c >= 10 && c <= 12)) {
            const nat = getNaturalTerrainType(r, c);
            if (['olive_tree', 'palm_tree', 'cypress_tree', 'desert_rock'].includes(nat)) {
              drawNaturalTree(ctx, pt.x, pt.y, nat, timeSec);
            }
          }
        }
      }

      // 4) 구역 오버레이 반경 표시
      if (overlayMode !== 'normal') {
        for (let r = 0; r < MAP_SIZE; r++) {
          for (let c = 0; c < MAP_SIZE; c++) {
            const cell = grid[r]?.[c];
            if (!cell || !cell.isRoot) continue;
            let rad = 0;
            let col = 'rgba(56, 189, 248, 0.35)';
            if (overlayMode === 'water' && ['well', 'aqueduct', 'fountain'].includes(cell.type)) {
              rad = cell.type === 'fountain' ? 5.5 : 4.2;
              col = 'rgba(14, 165, 233, 0.32)';
            } else if (overlayMode === 'food' && ['bread_market', 'fish_market', 'wheat_farm', 'fishery', 'granary'].includes(cell.type)) {
              rad = 5.0;
              col = 'rgba(34, 197, 94, 0.30)';
            } else if (overlayMode === 'faith' && ['synagogue', 'temple', 'golgotha', 'beatitudes', 'gethsemane'].includes(cell.type)) {
              rad = cell.type === 'temple' ? 8.0 : 5.8;
              col = 'rgba(245, 158, 11, 0.32)';
            }
            if (rad > 0) {
              const elev = Math.max(0, getZoneMeta(getZoneIdAt(r, c)).elevation);
              const pt = isoProject(r + ((cell.h || 1) - 1) / 2, c + ((cell.w || 1) - 1) / 2, elev);
              ctx.save();
              ctx.beginPath();
              ctx.ellipse(pt.x, pt.y, rad * TILE_W * 0.5, rad * TILE_H * 0.5, 0, 0, Math.PI * 2);
              ctx.fillStyle = col;
              ctx.fill();
              ctx.strokeStyle = col.replace('0.3', '0.8');
              ctx.lineWidth = 1.6;
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      }

      // 5) 건설 호버 프리뷰
      if (hoverCoord) {
        const { r, c } = hoverCoord;
        const bMeta = BUILDINGS[selectedTool];
        const w = bMeta?.w || 1;
        const h = bMeta?.h || 1;
        let canBuild = selectedTool === 'inspect' || selectedTool === 'demolish';
        if (bMeta) {
          canBuild = true;
          for (let dr = 0; dr < h; dr++) {
            for (let dc = 0; dc < w; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (
                nr >= MAP_SIZE ||
                nc >= MAP_SIZE ||
                getZoneIdAt(nr, nc) === 'siloam_water' ||
                grid[nr]?.[nc] !== null
              ) {
                canBuild = false;
              }
            }
          }
        }
        const elev = Math.max(0, getZoneMeta(getZoneIdAt(r, c)).elevation);
        const pt = isoProject(r + (h - 1) / 2, c + (w - 1) / 2, elev);
        drawDiamond(
          ctx,
          pt.x,
          pt.y - 2,
          w * TILE_W,
          h * TILE_H,
          canBuild ? 'rgba(52, 211, 153, 0.36)' : 'rgba(248, 113, 113, 0.42)',
          canBuild ? '#10B981' : '#EF4444',
          2
        );
      }

      // 6) Y-Sorted 2.5D 건축물 + 보행자(Walkers) 렌더링 (앞뒤 깊이 완벽 정렬)
      const renderables = [];

      for (let r = 0; r < MAP_SIZE; r++) {
        for (let c = 0; c < MAP_SIZE; c++) {
          const cell = grid[r]?.[c];
          if (!cell || !cell.isRoot || cell.type === 'road' || cell.type === 'plaza') continue;
          const bw = cell.w || 1;
          const bh = cell.h || 1;
          const elev = Math.max(0, getZoneMeta(getZoneIdAt(r, c)).elevation);
          const centerR = r + (bh - 1) / 2;
          const centerC = c + (bw - 1) / 2;
          const pt = isoProject(centerR, centerC, elev);
          renderables.push({
            kind: 'building',
            depth: r + bh - 0.5 + (c + bw - 0.5),
            cell,
            x: pt.x,
            y: pt.y
          });
        }
      }

      // 보행자 위치 부드러운 보간
      (walkers || []).forEach((wk, idx) => {
        const key = wk.id || idx;
        const prev = walkerInterpRef.current[key] || { r: wk.r, c: wk.c };
        prev.r += (wk.r - prev.r) * 0.08;
        prev.c += (wk.c - prev.c) * 0.08;
        walkerInterpRef.current[key] = prev;

        const gr = Math.max(0, Math.min(MAP_SIZE - 1, Math.round(prev.r)));
        const gc = Math.max(0, Math.min(MAP_SIZE - 1, Math.round(prev.c)));
        const elev = Math.max(0, getZoneMeta(getZoneIdAt(gr, gc)).elevation);
        const pt = isoProject(prev.r, prev.c, elev);
        renderables.push({
          kind: 'walker',
          depth: prev.r + prev.c + 0.2,
          wk,
          idx,
          x: pt.x,
          y: pt.y
        });
      });

      renderables.sort((a, b) => a.depth - b.depth);

      renderables.forEach((item) => {
        if (item.kind === 'building') {
          const { cell, x, y } = item;
          const sprKey = cell.type === 'house' ? `house_${cell.level || 1}` : cell.type;
          const aiImg = spriteAtlasRef.current[sprKey];

          if (aiImg && aiImg.complete && aiImg.naturalWidth > 0) {
            // AI 생성 투명 PNG 아이소메트릭 스프라이트 자동 렌더링!
            const drawW = (cell.w || 1) * TILE_W * 1.08;
            const drawH = drawW * (aiImg.naturalHeight / aiImg.naturalWidth);
            ctx.fillStyle = 'rgba(35, 22, 10, 0.22)';
            ctx.beginPath();
            ctx.ellipse(x, y + 2, drawW * 0.42, drawW * 0.21, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(aiImg, x - drawW / 2, y + (cell.h || 1) * (TILE_H * 0.42) - drawH, drawW, drawH);
            if (isLitNight) drawWarmGlow(ctx, x, y - drawH * 0.32, drawW * 0.35, 0.45);
          } else {
            // 내장 AD 30 중동 석회암 2.5D 프로시저럴 렌더링
            drawProceduralBuilding(ctx, cell, x, y, isLitNight, timeSec);
          }
        } else {
          // 보행자 (예수님, 제자, 대상, 순례객)
          const { wk, idx, x, y } = item;
          const bob = Math.abs(Math.sin(timeSec * 6.5 + idx)) * 2.5;
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.ellipse(x, y + 1, 5.5, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();

          const robeCol =
            wk.type === 'jesus' ? '#FFFFFF' :
            wk.type === 'disciple' ? '#1D4ED8' :
            wk.type === 'merchant' ? '#B45309' : '#9333EA';

          ctx.fillStyle = robeCol;
          ctx.beginPath();
          ctx.roundRect(x - 4, y - 14 - bob, 8, 13, 3);
          ctx.fill();

          ctx.fillStyle = '#FDE68A';
          ctx.beginPath();
          ctx.arc(x, y - 17 - bob, 3.6, 0, Math.PI * 2);
          ctx.fill();

          if (wk.type === 'jesus') {
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(x, y - 18 - bob, 6, 0, Math.PI * 2);
            ctx.stroke();
            if (isLitNight) drawWarmGlow(ctx, x, y - 14, 18, 0.55);
          }
        }
      });

      // 7) 랜드마크 지명 라벨 (성전산 미완공 안내 & 실로암 못)
      const templeSlotEmpty = !grid[2]?.[10];
      if (templeSlotEmpty) {
        const tp = isoProject(3, 11, 2);
        ctx.fillStyle = 'rgba(28, 20, 12, 0.72)';
        ctx.beginPath();
        ctx.roundRect(tp.x - 62, tp.y - 16, 124, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 10.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('성전산 · 헤롯 성전(3×3)', tp.x, tp.y - 2);
      }

      const sp = isoProject(13.5, 11.5, 0);
      ctx.fillStyle = 'rgba(12, 52, 72, 0.78)';
      ctx.beginPath();
      ctx.roundRect(sp.x - 46, sp.y + 10, 92, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('기혼샘 · 실로암 못', sp.x, sp.y + 23);

      // 8) 건축 먼지 파티클 효과
      dustEffectsRef.current = dustEffectsRef.current.filter((d) => nowMs - d.startedAt < 650);
      dustEffectsRef.current.forEach((d) => {
        const p = (nowMs - d.startedAt) / 650;
        ctx.strokeStyle = `rgba(245, 225, 190, ${(1 - p) * 0.75})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, 12 + p * 34, 6 + p * 17, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // 9) 터치 수확 버블
      (harvestBubbles || []).forEach((b) => {
        const elev = Math.max(0, getZoneMeta(getZoneIdAt(b.r, b.c)).elevation);
        const pt = isoProject(b.r, b.c, elev);
        const by = pt.y - 54 + Math.sin(timeSec * 3.5 + b.r) * 4;
        ctx.fillStyle = '#FFFBEB';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, by, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.icon || '🍞', pt.x, by + 1);
      });

      ctx.restore();

      // 10) 낮/노을/안식일(밤) 대기 컬러 필터
      if (isLitNight) {
        ctx.fillStyle = 'rgba(10, 18, 42, 0.24)';
        ctx.fillRect(0, 0, cw, ch);
      } else if (isSunset) {
        ctx.fillStyle = 'rgba(180, 75, 25, 0.14)';
        ctx.fillRect(0, 0, cw, ch);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [grid, walkers, hoverCoord, selectedTool, overlayMode, timeOfDay, isSabbath, harvestBubbles, spriteAtlasRef]);

  // =====================================================================
  // 마우스 & 터치 입력 핸들러 (드래그 팬 · 휠/핀치 줌 · 탭 건설 · 연속 도로)
  // =====================================================================
  const getCanvasPoint = (clientX, clientY) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top, w: rect.width, h: rect.height };
  };

  const handlePointerDown = (e) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    dragRef.current = {
      active: true,
      moved: false,
      startX: pt.x,
      startY: pt.y,
      camStartX: camRef.current.x,
      camStartY: camRef.current.y,
      pinchDist: null,
      pinchZoom: camRef.current.zoom
    };
    if (paintMode && isLinearTool) {
      const coord = screenToGrid(pt.x, pt.y, camRef.current, pt.w, pt.h);
      if (coord) handleTileAction(coord.r, coord.c);
    }
  };

  const handlePointerMove = (e) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    const coord = screenToGrid(pt.x, pt.y, camRef.current, pt.w, pt.h);
    setHoverCoord((prev) =>
      prev?.r === coord?.r && prev?.c === coord?.c ? prev : coord
    );

    if (!dragRef.current.active) return;

    if (paintMode && isLinearTool) {
      dragRef.current.moved = true;
      if (coord) handleTileAction(coord.r, coord.c);
      return;
    }

    const dx = pt.x - dragRef.current.startX;
    const dy = pt.y - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 7) dragRef.current.moved = true;

    if (dragRef.current.moved) {
      camRef.current.x = Math.max(-720, Math.min(720, dragRef.current.camStartX - dx / camRef.current.zoom));
      camRef.current.y = Math.max(-100, Math.min(720, dragRef.current.camStartY - dy / camRef.current.zoom));
    }
  };

  const handlePointerUp = (e) => {
    if (!dragRef.current.active) return;
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) {
      const pt = getCanvasPoint(e.clientX, e.clientY);
      const coord = screenToGrid(pt.x, pt.y, camRef.current, pt.w, pt.h);
      if (coord) handleTileAction(coord.r, coord.c);
    }
  };

  const handleWheel = (e) => {
    const delta = e.deltaY > 0 ? 0.92 : 1.08;
    camRef.current.zoom = Math.max(0.45, Math.min(2.1, camRef.current.zoom * delta));
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      dragRef.current.pinchDist = dist;
      dragRef.current.pinchZoom = camRef.current.zoom;
      dragRef.current.moved = true;
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && dragRef.current.pinchDist) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = dist / dragRef.current.pinchDist;
      camRef.current.zoom = Math.max(0.45, Math.min(2.1, dragRef.current.pinchZoom * ratio));
    }
  };

  const hoveredZone = hoverCoord ? getZoneMeta(getZoneIdAt(hoverCoord.r, hoverCoord.c)) : null;
  const seasonMeta = SEASON_LABELS[seasonIdx % 4] || SEASON_LABELS[0];

  return (
    <div className="flex-1 relative overflow-hidden w-full h-full select-none touch-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        className="w-full h-full block cursor-grab active:cursor-grabbing"
      />

      {/* 상단 1줄 컴팩트 AD 30 상태 스트립 (안식일 7일 · 절기 · 순례객 · 구역 시너지) */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-1.5 z-20">
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1E160E]/88 border border-[#C6A26B]/45 text-[#FAF0DC] text-[11px] font-bold backdrop-blur-md shadow-md">
          <span style={{ color: seasonMeta.color }} className="font-black">
            {seasonMeta.name}
          </span>
          <span className="text-white/30">|</span>
          <div className="flex items-center gap-0.5" title="6일 생산 후 7일째 안식일(등불 점등)">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <span
                key={d}
                className={`w-3.5 h-3.5 rounded-full text-[8.5px] flex items-center justify-center font-mono ${
                  d === 7
                    ? dayOfWeek === 7
                      ? 'bg-amber-400 text-[#1E160E] font-black shadow-[0_0_8px_#FACC15]'
                      : 'bg-amber-900/60 text-amber-200'
                    : d <= dayOfWeek
                    ? 'bg-[#D97706] text-white'
                    : 'bg-white/10 text-white/45'
                }`}
              >
                {d === 7 ? '안' : d}
              </span>
            ))}
          </div>
          {isSabbath && <span className="text-amber-300 text-[10px]">안식일</span>}
          {!isSabbath && sabbathBlessing && <span className="text-emerald-300 text-[10px]">축복+20%</span>}
          <span className="text-white/30 hidden sm:inline">|</span>
          <span className="text-sky-200 hidden sm:inline">
            순례객 {pilgrims}/{pilgrimCapacity}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {isLinearTool && (
            <button
              type="button"
              onClick={() => setPaintMode((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer shadow-md ${
                paintMode
                  ? 'bg-amber-600 border-amber-400 text-white'
                  : 'bg-[#1E160E]/85 border-[#C6A26B]/40 text-[#FAF0DC]'
              }`}
            >
              연속 시공 {paintMode ? 'ON' : 'OFF'}
            </button>
          )}
          {hoveredZone && (
            <div className="px-3 py-1.5 rounded-xl bg-[#1E160E]/88 border border-[#C6A26B]/45 text-[#FAF0DC] text-[11px] backdrop-blur-md shadow-md">
              <span className="font-black text-amber-300 mr-1.5">{hoveredZone.name}</span>
              <span className="text-white/80 hidden md:inline">{hoveredZone.bonusLabel}</span>
            </div>
          )}
        </div>
      </div>

      {/* 신약 시대 딜레마 경영 이벤트 카드 모달 */}
      {activeDilemma && (
        <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF3E6] border-2 border-[#B88C4A] text-[#2A1D12] shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#D8C3A0] pb-2.5">
              <span className="px-2.5 py-0.5 rounded-md bg-[#9A3412] text-white text-[11px] font-bold">
                {activeDilemma.badge}
              </span>
              <span className="text-[11px] font-bold text-[#8C6239]">{activeDilemma.verse}</span>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-[17px] font-black tracking-tight">{activeDilemma.title}</h3>
              <p className="text-[13px] leading-relaxed text-[#4E3A26] break-keep">{activeDilemma.desc}</p>
            </div>

            <div className="space-y-2 pt-1">
              {activeDilemma.choices.map((ch, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => resolveDilemma(idx)}
                  className="w-full text-left p-3 rounded-xl bg-white hover:bg-[#FEF3C7] border border-[#D4B98C] transition-colors cursor-pointer space-y-0.5 shadow-2xs"
                >
                  <div className="text-[13px] font-black text-[#1F140A]">{ch.label}</div>
                  <div className="text-[11.5px] font-bold text-[#9A3412]">{ch.effectDesc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}