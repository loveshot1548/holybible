// src/metaverse/LegoBrickCore.js
// Authentic LEGO CAD Geometry Core (8mm pitch : 9.6mm brick : 3.2mm plate : 4.8mm stud : 0.2mm inter-brick seam)
// Zero-Stutter GPU Singleton Geometries · Photorealistic ABS (IOR 1.54) & Trans-PC (IOR 1.58) PBR · Safe WebGL Guard
import React, { useMemo, useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

// =====================================================================
// 1. Official LEGO Engineering Dimensions (1 Stud Pitch = 8.0mm -> 0.50 world unit)
// =====================================================================
export const LEGO_SPEC = {
  PITCH: 0.50,        // 8.0 mm stud-to-stud pitch
  SEAM_GAP: 0.0125,   // 0.2 mm inter-brick clearance (0.1mm per side)
  PLATE_H: 0.20,      // 3.2 mm plate height (exact 1/3 brick)
  BRICK_H: 0.60,      // 9.6 mm standard brick height (3 plates)
  STUD_R: 0.15,       // 4.8 mm stud diameter (radius 2.4 mm)
  STUD_H: 0.106,      // 1.7 mm stud height
  TUBE_OUT_R: 0.203,  // 6.51 mm underside clutch tube outer diameter
  TUBE_IN_R: 0.150,   // 4.80 mm underside clutch tube inner diameter
  BEVEL: 0.010,       // crisp injection-molded edge chamfer
  WALL_T: 0.075       // 1.2 mm LEGO wall thickness
};

// Shortest-arc angle interpolation (eliminates ±PI 360-degree spin glitch)
export function dampAngleY(current, target, lambda, dt) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * Math.min(dt, 0.1)));
}

// =====================================================================
// 2. Official LEGO / BrickLink Curated Color Palette (30 Authentic Colors)
// =====================================================================
export const OFFICIAL_LEGO_COLORS = [
  // Solid ABS Colors
  { id: 'bright_red', label: '브라이트 레드', hex: '#C91A09', finish: 'solid' },
  { id: 'dark_red', label: '다크 레드', hex: '#720E0F', finish: 'solid' },
  { id: 'bright_orange', label: '오렌지', hex: '#FE8A18', finish: 'solid' },
  { id: 'coral', label: '코랄', hex: '#FF698F', finish: 'solid' },
  { id: 'bright_yellow', label: '브라이트 옐로우', hex: '#F2CD37', finish: 'solid' },
  { id: 'lime', label: '라임', hex: '#BBE90B', finish: 'solid' },
  { id: 'bright_green', label: '브라이트 그린', hex: '#4B9F4A', finish: 'solid' },
  { id: 'dark_green', label: '다크 그린', hex: '#237841', finish: 'solid' },
  { id: 'sand_green', label: '샌드 그린', hex: '#A0BCAC', finish: 'solid' },
  { id: 'medium_azure', label: '미디엄 애저', hex: '#36AEBF', finish: 'solid' },
  { id: 'dark_azure', label: '다크 애저', hex: '#078BC9', finish: 'solid' },
  { id: 'bright_blue', label: '브라이트 블루', hex: '#0055BF', finish: 'solid' },
  { id: 'dark_blue', label: '다크 블루', hex: '#0A3463', finish: 'solid' },
  { id: 'magenta', label: '마젠타', hex: '#923978', finish: 'solid' },
  { id: 'bright_pink', label: '브라이트 핑크', hex: '#E4ADC8', finish: 'solid' },
  { id: 'white', label: '화이트', hex: '#F4F6F8', finish: 'solid' },
  { id: 'tan', label: '탄 베이지', hex: '#E4CD9E', finish: 'solid' },
  { id: 'dark_tan', label: '다크 탄', hex: '#958A73', finish: 'solid' },
  { id: 'reddish_brown', label: '레디시 브라운', hex: '#582A12', finish: 'solid' },
  { id: 'light_b_gray', label: '라이트 그레이', hex: '#A0A5A9', finish: 'solid' },
  { id: 'dark_b_gray', label: '다크 그레이', hex: '#6C6E68', finish: 'solid' },
  { id: 'black', label: '블랙', hex: '#1B2A34', finish: 'solid' },
  // Translucent Polycarbonate (Trans)
  { id: 'trans_clear', label: '투명 클리어', hex: '#E2F1F8', finish: 'trans' },
  { id: 'trans_light_blue', label: '투명 블루', hex: '#68C3E2', finish: 'trans' },
  { id: 'trans_yellow', label: '투명 옐로우', hex: '#F5CD2F', finish: 'trans' },
  { id: 'trans_orange', label: '투명 오렌지', hex: '#F08F1C', finish: 'trans' },
  { id: 'trans_neon_green', label: '투명 네온그린', hex: '#84CC16', finish: 'trans' },
  { id: 'trans_red', label: '투명 레드', hex: '#C91A09', finish: 'trans' },
  // Pearl Metallic & LED Glow
  { id: 'pearl_gold', label: '펄 골드', hex: '#AA7F2E', finish: 'metal' },
  { id: 'flat_silver', label: '플랫 실버', hex: '#898788', finish: 'metal' }
];

export const OFFICIAL_COLOR_MAP = OFFICIAL_LEGO_COLORS.reduce((acc, c) => {
  acc[c.hex.toUpperCase()] = c;
  acc[c.id] = c;
  return acc;
}, {});

// =====================================================================
// 3. 24 Authentic Usable LEGO Brick Catalog (True 8mm : 3.2mm : 9.6mm CAD Proportions)
// =====================================================================
export const LEGO_PART_CATEGORIES = [
  { id: 'all', label: '전체' },
  { id: 'brick', label: '기본 브릭' },
  { id: 'plate', label: '플레이트·타일' },
  { id: 'slope', label: '지붕·경사' },
  { id: 'arch', label: '아치·원형' },
  { id: 'arch_elem', label: '창문·문·소품' }
];

export const ULTRA_LEGO_SHAPES = [
  // 기본 브릭 (3 plates = 0.60)
  { id: 'brick_1x1', cat: 'brick', label: '1×1 브릭', partNo: '3005', sx: 1, sz: 1, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_1x2', cat: 'brick', label: '1×2 브릭', partNo: '3004', sx: 1, sz: 2, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_1x3', cat: 'brick', label: '1×3 브릭', partNo: '3622', sx: 1, sz: 3, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_1x4', cat: 'brick', label: '1×4 브릭', partNo: '3010', sx: 1, sz: 4, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_2x2', cat: 'brick', label: '2×2 브릭', partNo: '3003', sx: 2, sz: 2, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_2x3', cat: 'brick', label: '2×3 브릭', partNo: '3002', sx: 2, sz: 3, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_2x4', cat: 'brick', label: '2×4 브릭', partNo: '3001', sx: 2, sz: 4, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_2x6', cat: 'brick', label: '2×6 브릭', partNo: '2456', sx: 2, sz: 6, h: 0.60, studs: true, kind: 'box' },

  // 플레이트 & 매끈한 타일 (1 plate = 0.20)
  { id: 'plate_1x2', cat: 'plate', label: '1×2 플레이트', partNo: '3023', sx: 1, sz: 2, h: 0.20, studs: true, kind: 'box' },
  { id: 'plate_2x2', cat: 'plate', label: '2×2 플레이트', partNo: '3022', sx: 2, sz: 2, h: 0.20, studs: true, kind: 'box' },
  { id: 'plate_2x4', cat: 'plate', label: '2×4 플레이트', partNo: '3020', sx: 2, sz: 4, h: 0.20, studs: true, kind: 'box' },
  { id: 'plate_4x4', cat: 'plate', label: '4×4 베이스판', partNo: '3031', sx: 4, sz: 4, h: 0.20, studs: true, kind: 'box' },
  { id: 'tile_1x2', cat: 'plate', label: '1×2 타일', partNo: '3069', sx: 1, sz: 2, h: 0.20, studs: false, kind: 'tile' },
  { id: 'tile_2x2', cat: 'plate', label: '2×2 타일', partNo: '3068', sx: 2, sz: 2, h: 0.20, studs: false, kind: 'tile' },
  { id: 'jumper_1x2', cat: 'plate', label: '1×2 점퍼판', partNo: '15573', sx: 1, sz: 2, h: 0.20, studs: true, kind: 'jumper' },

  // 지붕 · 경사 · 커브 슬로프
  { id: 'slope_1x2', cat: 'slope', label: '1×2 45°지붕', partNo: '3040', sx: 1, sz: 2, h: 0.60, studs: true, kind: 'slope45' },
  { id: 'slope_2x2', cat: 'slope', label: '2×2 45°지붕', partNo: '3039', sx: 2, sz: 2, h: 0.60, studs: true, kind: 'slope45' },
  { id: 'slope_corner_2x2', cat: 'slope', label: '2×2 코너지붕', partNo: '3045', sx: 2, sz: 2, h: 0.60, studs: true, kind: 'corner_slope' },
  { id: 'slope_inv_1x2', cat: 'slope', label: '1×2 역경사', partNo: '3665', sx: 1, sz: 2, h: 0.60, studs: true, kind: 'slope_inv' },
  { id: 'curved_2x2', cat: 'slope', label: '2×2 곡면슬로프', partNo: '15068', sx: 2, sz: 2, h: 0.40, studs: false, kind: 'curved' },

  // 아치 · 원통 · 콘
  { id: 'arch_1x4', cat: 'arch', label: '1×4 아치', partNo: '3659', sx: 4, sz: 1, h: 0.60, studs: true, kind: 'arch' },
  { id: 'round_1x1', cat: 'arch', label: '1×1 원통', partNo: '3062', sx: 1, sz: 1, h: 0.60, studs: true, kind: 'round' },
  { id: 'cylinder_2x2', cat: 'arch', label: '2×2 기둥', partNo: '3941', sx: 2, sz: 2, h: 0.60, studs: true, kind: 'cylinder2x2' },
  { id: 'cone_1x1', cat: 'arch', label: '1×1 원뿔', partNo: '4589', sx: 1, sz: 1, h: 0.60, studs: true, kind: 'cone' },

  // 건축 실사용 파츠 (창문 · 문 · 울타리 · LED 램프 · 꽃)
  { id: 'window_1x2', cat: 'arch_elem', label: '1×2 유리창', partNo: '60592', sx: 2, sz: 1, h: 1.20, studs: true, kind: 'window' },
  { id: 'door_1x4', cat: 'arch_elem', label: '1×4 출입문', partNo: '60596', sx: 4, sz: 1, h: 1.80, studs: true, kind: 'door' },
  { id: 'fence_1x4', cat: 'arch_elem', label: '1×4 울타리', partNo: '3633', sx: 4, sz: 1, h: 0.60, studs: true, kind: 'fence' },
  { id: 'lamp_1x1', cat: 'arch_elem', label: '1×1 LED등', partNo: '3062L', sx: 1, sz: 1, h: 0.60, studs: true, kind: 'lamp' }
];

export const ULTRA_SHAPE_MAP = ULTRA_LEGO_SHAPES.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {});

// 1-Click 실사용 레고 블루프린트 (즉시 조립 세트)
export const LEGO_BLUEPRINTS = [
  {
    id: 'bp_mini_chapel',
    label: '미니 브릭 예배당',
    desc: '화이트 벽면 + 레드 지붕 + 유리창 + 황금 십자가',
    parts: [
      // 바닥 베이스
      { shape: 'plate_4x4', color: '#A0A5A9', dx: 0, dy: 0, dz: 0, rot: 0 },
      // 1층 벽
      { shape: 'brick_1x4', color: '#F4F6F8', dx: 0, dy: 0.20, dz: -0.75, rot: Math.PI / 2 },
      { shape: 'window_1x2', color: '#582A12', dx: -0.75, dy: 0.20, dz: 0, rot: Math.PI / 2 },
      { shape: 'window_1x2', color: '#582A12', dx: 0.75, dy: 0.20, dz: 0, rot: Math.PI / 2 },
      { shape: 'arch_1x4', color: '#E4CD9E', dx: 0, dy: 0.20, dz: 0.75, rot: 0 },
      // 2층 벽
      { shape: 'brick_1x4', color: '#F4F6F8', dx: 0, dy: 0.80, dz: -0.75, rot: Math.PI / 2 },
      { shape: 'brick_1x4', color: '#F4F6F8', dx: 0, dy: 0.80, dz: 0.75, rot: Math.PI / 2 },
      // 지붕 슬로프
      { shape: 'slope_2x2', color: '#C91A09', dx: -0.5, dy: 1.40, dz: -0.5, rot: Math.PI / 2 },
      { shape: 'slope_2x2', color: '#C91A09', dx: -0.5, dy: 1.40, dz: 0.5, rot: Math.PI / 2 },
      { shape: 'slope_2x2', color: '#C91A09', dx: 0.5, dy: 1.40, dz: -0.5, rot: -Math.PI / 2 },
      { shape: 'slope_2x2', color: '#C91A09', dx: 0.5, dy: 1.40, dz: 0.5, rot: -Math.PI / 2 },
      // 종탑 + 황금 십자가
      { shape: 'brick_1x1', color: '#F4F6F8', dx: 0, dy: 2.00, dz: 0, rot: 0 },
      { shape: 'round_1x1', color: '#AA7F2E', dx: 0, dy: 2.60, dz: 0, rot: 0 },
      { shape: 'plate_1x2', color: '#AA7F2E', dx: 0, dy: 3.00, dz: 0, rot: Math.PI / 2 }
    ]
  },
  {
    id: 'bp_garden_arch',
    label: '정원 아치 게이트',
    desc: '기둥 + 아치 + 양쪽 LED 랜턴',
    parts: [
      { shape: 'plate_2x4', color: '#A0A5A9', dx: 0, dy: 0, dz: 0, rot: Math.PI / 2 },
      { shape: 'brick_1x1', color: '#E4CD9E', dx: -0.75, dy: 0.20, dz: 0, rot: 0 },
      { shape: 'brick_1x1', color: '#E4CD9E', dx: 0.75, dy: 0.20, dz: 0, rot: 0 },
      { shape: 'brick_1x1', color: '#F4F6F8', dx: -0.75, dy: 0.80, dz: 0, rot: 0 },
      { shape: 'brick_1x1', color: '#F4F6F8', dx: 0.75, dy: 0.80, dz: 0, rot: 0 },
      { shape: 'arch_1x4', color: '#582A12', dx: 0, dy: 1.40, dz: 0, rot: 0 },
      { shape: 'lamp_1x1', color: '#F5CD2F', dx: -0.75, dy: 2.00, dz: 0, rot: 0 },
      { shape: 'lamp_1x1', color: '#F5CD2F', dx: 0.75, dy: 2.00, dz: 0, rot: 0 },
      { shape: 'tile_1x2', color: '#237841', dx: 0, dy: 2.00, dz: 0, rot: Math.PI / 2 }
    ]
  },
  {
    id: 'bp_cafe_kiosk',
    label: '레고 커피 부스',
    desc: '카운터 + 스트라이프 어닝 + 유리창',
    parts: [
      { shape: 'plate_4x4', color: '#6C6E68', dx: 0, dy: 0, dz: 0, rot: 0 },
      { shape: 'brick_1x4', color: '#582A12', dx: 0, dy: 0.20, dz: 0.5, rot: Math.PI / 2 },
      { shape: 'tile_1x2', color: '#F4F6F8', dx: -0.5, dy: 0.80, dz: 0.5, rot: Math.PI / 2 },
      { shape: 'tile_1x2', color: '#F4F6F8', dx: 0.5, dy: 0.80, dz: 0.5, rot: Math.PI / 2 },
      { shape: 'round_1x1', color: '#1B2A34', dx: -0.75, dy: 0.80, dz: 0.5, rot: 0 },
      { shape: 'round_1x1', color: '#1B2A34', dx: 0.75, dy: 0.80, dz: 0.5, rot: 0 },
      { shape: 'round_1x1', color: '#1B2A34', dx: -0.75, dy: 1.40, dz: 0.5, rot: 0 },
      { shape: 'round_1x1', color: '#1B2A34', dx: 0.75, dy: 1.40, dz: 0.5, rot: 0 },
      { shape: 'slope_1x2', color: '#C91A09', dx: -0.75, dy: 2.00, dz: 0.5, rot: 0 },
      { shape: 'slope_1x2', color: '#F4F6F8', dx: -0.25, dy: 2.00, dz: 0.5, rot: 0 },
      { shape: 'slope_1x2', color: '#C91A09', dx: 0.25, dy: 2.00, dz: 0.5, rot: 0 },
      { shape: 'slope_1x2', color: '#F4F6F8', dx: 0.75, dy: 2.00, dz: 0.5, rot: 0 }
    ]
  },
  {
    id: 'bp_glow_pillar',
    label: '크리스탈 등대 타워',
    desc: '2×2 원형 기둥 + 투명 블루 유리 + LED 탑',
    parts: [
      { shape: 'plate_2x2', color: '#6C6E68', dx: 0, dy: 0, dz: 0, rot: 0 },
      { shape: 'cylinder_2x2', color: '#F4F6F8', dx: 0, dy: 0.20, dz: 0, rot: 0 },
      { shape: 'cylinder_2x2', color: '#C91A09', dx: 0, dy: 0.80, dz: 0, rot: 0 },
      { shape: 'cylinder_2x2', color: '#68C3E2', dx: 0, dy: 1.40, dz: 0, rot: 0 },
      { shape: 'lamp_1x1', color: '#F5CD2F', dx: 0, dy: 2.00, dz: 0, rot: 0 },
      { shape: 'cone_1x1', color: '#1B2A34', dx: 0, dy: 2.60, dz: 0, rot: 0 }
    ]
  }
];

export function getUltraPieceBounds(part) {
  const spec = ULTRA_SHAPE_MAP[part.shape] || ULTRA_LEGO_SHAPES[0];
  const rotNorm = Math.round(((part.rot || 0) % (Math.PI * 2)) / (Math.PI / 2)) & 3;
  const swapped = rotNorm === 1 || rotNorm === 3;
  const w = (swapped ? spec.sz : spec.sx) * LEGO_SPEC.PITCH;
  const d = (swapped ? spec.sx : spec.sz) * LEGO_SPEC.PITCH;
  const h = spec.h;
  return {
    w,
    d,
    h,
    minX: part.x - w / 2,
    maxX: part.x + w / 2,
    minY: part.y,
    maxY: part.y + h,
    minZ: part.z - d / 2,
    maxZ: part.z + d / 2
  };
}

// =====================================================================
// 4. Procedural ABS Micro-Roughness Map & GPU Singleton Geometries
// =====================================================================
let _absMicroRoughnessTex = null;
export function getAbsMicroRoughnessTexture() {
  if (_absMicroRoughnessTex) return _absMicroRoughnessTex;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    // Subtle injection-molded ABS sheen micro-variation (218..244 -> low roughness variance)
    const v = 224 + ((i * 73 + (i >> 3) * 19) % 24);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  _absMicroRoughnessTex = tex;
  return tex;
}

// Photorealistic LEGO Material Factory Props (IOR 1.54 ABS / IOR 1.58 Trans-PC / Metallic Pearl)
export function getLegoMaterialProps(hexColor, finishOverride = null, isGhost = false, isGhostValid = true) {
  const meta = OFFICIAL_COLOR_MAP[String(hexColor || '').toUpperCase()];
  const finish = finishOverride || meta?.finish || 'solid';
  const color = isGhost ? (isGhostValid ? hexColor : '#EF4444') : hexColor;

  if (isGhost) {
    return {
      color,
      transparent: true,
      opacity: isGhostValid ? 0.62 : 0.72,
      roughness: 0.14,
      metalness: 0.0,
      emissive: isGhostValid ? color : '#DC2626',
      emissiveIntensity: isGhostValid ? 0.24 : 0.55,
      depthWrite: false
    };
  }

  if (finish === 'trans') {
    return {
      color,
      transparent: true,
      opacity: 0.76,
      roughness: 0.06,
      metalness: 0.0,
      ior: 1.58,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.35
    };
  }

  if (finish === 'metal') {
    return {
      color,
      roughness: 0.18,
      metalness: 0.78,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.3
    };
  }

  return {
    color,
    roughness: 0.145,
    metalness: 0.0,
    ior: 1.54,
    clearcoat: 0.90,
    clearcoatRoughness: 0.095,
    reflectivity: 0.65,
    envMapIntensity: 1.15,
    roughnessMap: getAbsMicroRoughnessTexture()
  };
}

// =====================================================================
// 5. GPU Singleton Geometry Cache (Zero Per-Brick Geometry Allocation!)
// =====================================================================
const _geoCache = new Map();

// Authentic Beveled LEGO Stud with top micro-rim (LatheGeometry — crisp highlight catch on rim!)
export function getBeveledLegoStudGeo() {
  if (_geoCache.has('__stud__')) return _geoCache.get('__stud__');
  const r = LEGO_SPEC.STUD_R;
  const h = LEGO_SPEC.STUD_H;
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(r, 0),
    new THREE.Vector2(r, h - 0.014),
    new THREE.Vector2(r - 0.014, h),
    new THREE.Vector2(r * 0.58, h),
    new THREE.Vector2(r * 0.56, h + 0.006), // subtle embossed cap detail
    new THREE.Vector2(0.001, h + 0.006)
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  _geoCache.set('__stud__', geo);
  return geo;
}

// Underside Anti-Stud Clutch Tube (6.51mm OD / 4.80mm ID)
export function getClutchTubeGeo(height = 0.48) {
  const key = `__tube_${height.toFixed(2)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, LEGO_SPEC.TUBE_OUT_R, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, LEGO_SPEC.TUBE_IN_R, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 16 });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

// Chamfered Box Brick Geometry (exact 0.2mm seam gap + beveled corners for specular edge highlights!)
export function getChamferedBrickGeo(w, h, d, isTile = false) {
  const key = `box_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${isTile ? 1 : 0}`;
  if (_geoCache.has(key)) return _geoCache.get(key);

  const bw = Math.max(0.08, w - LEGO_SPEC.SEAM_GAP);
  const bd = Math.max(0.08, d - LEGO_SPEC.SEAM_GAP);
  const bh = Math.max(0.06, h - 0.004);
  const bev = LEGO_SPEC.BEVEL;

  const shape = new THREE.Shape();
  const hw = bw / 2 - bev;
  const hd = bd / 2 - bev;
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, bh - bev * 2),
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2,
    steps: 1
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bev, 0);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getSlope45Geo(w, h, d) {
  const key = `slope45_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const bw = w - LEGO_SPEC.SEAM_GAP;
  const bd = d - LEGO_SPEC.SEAM_GAP;
  const bev = LEGO_SPEC.BEVEL;
  const flatTopZ = -bd / 2 + LEGO_SPEC.PITCH * 0.94;
  const shape = new THREE.Shape();
  shape.moveTo(-bd / 2, 0);
  shape.lineTo(bd / 2, 0);
  shape.lineTo(bd / 2, LEGO_SPEC.PLATE_H * 0.42);
  shape.lineTo(flatTopZ, h);
  shape.lineTo(-bd / 2, h);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, bw - bev * 2),
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2
  });
  geo.translate(0, 0, -(bw - bev * 2) / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getInvertedSlopeGeo(w, h, d) {
  const key = `slopeInv_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const bw = w - LEGO_SPEC.SEAM_GAP;
  const bd = d - LEGO_SPEC.SEAM_GAP;
  const bev = LEGO_SPEC.BEVEL;
  const shape = new THREE.Shape();
  shape.moveTo(-bd / 2, 0);
  shape.lineTo(-bd / 2 + LEGO_SPEC.PITCH * 0.95, 0);
  shape.lineTo(bd / 2, h - LEGO_SPEC.PLATE_H * 0.35);
  shape.lineTo(bd / 2, h);
  shape.lineTo(-bd / 2, h);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, bw - bev * 2),
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2
  });
  geo.translate(0, 0, -(bw - bev * 2) / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getCurvedSlopeGeo(w, h, d) {
  const key = `curved_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const bw = w - LEGO_SPEC.SEAM_GAP;
  const bd = d - LEGO_SPEC.SEAM_GAP;
  const bev = LEGO_SPEC.BEVEL;
  const shape = new THREE.Shape();
  shape.moveTo(-bd / 2, 0);
  shape.lineTo(bd / 2, 0);
  shape.lineTo(bd / 2, h * 0.22);
  shape.quadraticCurveTo(bd * 0.14, h * 0.96, -bd * 0.35, h);
  shape.lineTo(-bd / 2, h);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, bw - bev * 2),
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2
  });
  geo.translate(0, 0, -(bw - bev * 2) / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getCornerSlopeGeo(w, h, d) {
  const key = `corner_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const hw = (w - LEGO_SPEC.SEAM_GAP) / 2;
  const hd = (d - LEGO_SPEC.SEAM_GAP) / 2;
  const lip = LEGO_SPEC.PLATE_H * 0.38;
  // Clean pyramid-corner roof hip geometry with flat 1x1 stud corner at (-hw, -hd)
  const positions = new Float32Array([
    // Bottom
    -hw, 0, -hd,  hw, 0, -hd,  hw, 0, hd,
    -hw, 0, -hd,  hw, 0, hd,  -hw, 0, hd,
    // Top 1x1 stud deck
    -hw, h, -hd,  0, h, -hd,   0, h, 0,
    -hw, h, -hd,  0, h, 0,    -hw, h, 0,
    // Back wall (-Z)
    -hw, 0, -hd,  -hw, h, -hd,  0, h, -hd,
    -hw, 0, -hd,   0, h, -hd,   hw, lip, -hd,
    -hw, 0, -hd,   hw, lip, -hd, hw, 0, -hd,
    // Left wall (-X)
    -hw, 0, -hd,  -hw, 0, hd,   -hw, lip, hd,
    -hw, 0, -hd,  -hw, lip, hd, -hw, h, 0,
    -hw, 0, -hd,  -hw, h, 0,    -hw, h, -hd,
    // Front lip (+Z)
    -hw, 0, hd,   hw, 0, hd,   hw, lip, hd,
    -hw, 0, hd,   hw, lip, hd, -hw, lip, hd,
    // Right lip (+X)
     hw, 0, -hd,  hw, lip, -hd, hw, lip, hd,
     hw, 0, -hd,  hw, lip, hd,  hw, 0, hd,
    // Slope face +Z
    -hw, h, 0,   -hw, lip, hd,  hw, lip, hd,
    -hw, h, 0,    hw, lip, hd,  0, h, 0,
    // Slope face +X
     0, h, -hd,   0, h, 0,      hw, lip, hd,
     0, h, -hd,   hw, lip, hd,  hw, lip, -hd
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getArchGeo(w, h, d) {
  const key = `arch_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const hw = (w - LEGO_SPEC.SEAM_GAP) / 2;
  const bd = d - LEGO_SPEC.SEAM_GAP;
  const bev = LEGO_SPEC.BEVEL;
  const archR = Math.max(0.24, hw - LEGO_SPEC.PITCH * 0.78);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, h);
  shape.lineTo(hw, h);
  shape.lineTo(hw, 0);
  shape.lineTo(archR, 0);
  shape.lineTo(archR, h * 0.22);
  shape.absarc(0, h * 0.22, archR, 0, Math.PI, false);
  shape.lineTo(-archR, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, bd - bev * 2),
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2
  });
  geo.translate(0, 0, -(bd - bev * 2) / 2);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getRoundBrickGeo(r, h) {
  const key = `round_${r.toFixed(3)}_${h.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(r - 0.01, 0),
    new THREE.Vector2(r, 0.012),
    new THREE.Vector2(r, h - 0.012),
    new THREE.Vector2(r - 0.01, h),
    new THREE.Vector2(0.001, h)
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getConeBrickGeo(rBot, rTop, h) {
  const key = `cone_${rBot.toFixed(3)}_${rTop.toFixed(3)}_${h.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(rBot, 0),
    new THREE.Vector2(rBot, 0.06),
    new THREE.Vector2(rTop, h - 0.02),
    new THREE.Vector2(rTop - 0.01, h),
    new THREE.Vector2(0.001, h)
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

// =====================================================================
// 6. High-Detail Authentic LEGO Brick Mesh Component (6-Face Stud Snapping + Anti-Stud Tubes)
// =====================================================================
export function AuthenticLegoBrick3D({
  part,
  isGhost = false,
  isGhostValid = true,
  mode = 'walk',
  selectedShape = 'brick_2x4',
  propRot = 0,
  layerOffset = 0,
  onHoverSnap = null,
  onClickPiece = null,
  onPickEyedropper = null,
  onRemove = null
}) {
  const spec = ULTRA_SHAPE_MAP[part.shape] || ULTRA_LEGO_SHAPES[6]; // default brick_2x4
  const color = part.color || '#C91A09';
  const finishMeta = OFFICIAL_COLOR_MAP[String(color).toUpperCase()];
  const isTrans = finishMeta?.finish === 'trans';
  const w = spec.sx * LEGO_SPEC.PITCH;
  const d = spec.sz * LEGO_SPEC.PITCH;
  const h = spec.h;

  const matProps = useMemo(
    () => getLegoMaterialProps(color, part.finish || null, isGhost, isGhostValid),
    [color, part.finish, isGhost, isGhostValid]
  );

  const studGeo = useMemo(() => getBeveledLegoStudGeo(), []);
  const bodyGeo = useMemo(() => {
    switch (spec.kind) {
      case 'slope45': return getSlope45Geo(w, h, d);
      case 'slope_inv': return getInvertedSlopeGeo(w, h, d);
      case 'curved': return getCurvedSlopeGeo(w, h, d);
      case 'corner_slope': return getCornerSlopeGeo(w, h, d);
      case 'arch': return getArchGeo(w, h, d);
      case 'round':
      case 'lamp': return getRoundBrickGeo(LEGO_SPEC.PITCH * 0.48, h);
      case 'cylinder2x2': return getRoundBrickGeo(LEGO_SPEC.PITCH * 0.98, h);
      case 'cone': return getConeBrickGeo(LEGO_SPEC.PITCH * 0.48, LEGO_SPEC.STUD_R * 1.15, h);
      default: return getChamferedBrickGeo(w, h, d, spec.kind === 'tile');
    }
  }, [spec.kind, w, h, d]);

  const studCoords = useMemo(() => {
    if (!spec.studs) return [];
    const list = [];
    if (spec.kind === 'jumper') {
      return [[0, 0]];
    }
    if (spec.kind === 'round' || spec.kind === 'cone' || spec.kind === 'lamp') {
      return [[0, 0]];
    }
    if (spec.kind === 'slope45') {
      for (let ix = 0; ix < spec.sx; ix++) {
        list.push([-(w / 2) + LEGO_SPEC.PITCH / 2 + ix * LEGO_SPEC.PITCH, -(d / 2) + LEGO_SPEC.PITCH / 2]);
      }
      return list;
    }
    if (spec.kind === 'corner_slope') {
      return [[-(w / 2) + LEGO_SPEC.PITCH / 2, -(d / 2) + LEGO_SPEC.PITCH / 2]];
    }
    for (let ix = 0; ix < spec.sx; ix++) {
      for (let iz = 0; iz < spec.sz; iz++) {
        list.push([
          -(w / 2) + LEGO_SPEC.PITCH / 2 + ix * LEGO_SPEC.PITCH,
          -(d / 2) + LEGO_SPEC.PITCH / 2 + iz * LEGO_SPEC.PITCH
        ]);
      }
    }
    return list;
  }, [spec.sx, spec.sz, spec.studs, spec.kind, w, d]);

  // Underside anti-stud clutch tubes for 2xN translucent or elevated bricks
  const tubeCoords = useMemo(() => {
    if (!isTrans || spec.sx < 2 || spec.sz < 2 || spec.kind !== 'box') return [];
    const list = [];
    for (let ix = 0; ix < spec.sx - 1; ix++) {
      for (let iz = 0; iz < spec.sz - 1; iz++) {
        list.push([
          -(w / 2) + LEGO_SPEC.PITCH * (ix + 1),
          -(d / 2) + LEGO_SPEC.PITCH * (iz + 1)
        ]);
      }
    }
    return list;
  }, [isTrans, spec.sx, spec.sz, spec.kind, w, d]);

  const tubeGeo = useMemo(() => (tubeCoords.length > 0 ? getClutchTubeGeo(Math.max(0.12, h - 0.08)) : null), [tubeCoords.length, h]);

  // Smart 6-Face Stud-to-Stud & Plate-Exact Snapping
  const computeAdjacentSnap = (e) => {
    const n = e.face?.normal
      ? e.face.normal.clone().transformDirection(e.object.matrixWorld).normalize()
      : new THREE.Vector3(0, 1, 0);
    const newB = getUltraPieceBounds({ shape: selectedShape, x: 0, y: 0, z: 0, rot: propRot });

    // Top face -> stack cleanly right on top of this brick!
    if (n.y > 0.55) {
      const snapStep = LEGO_SPEC.PITCH / 2; // 0.25 half-stud precision so odd/even bricks align cleanly!
      return [
        Math.round(e.point.x / snapStep) * snapStep,
        Number((part.y + h + layerOffset).toFixed(2)),
        Math.round(e.point.z / snapStep) * snapStep
      ];
    }
    // Bottom face -> hang underneath
    if (n.y < -0.55) {
      const snapStep = LEGO_SPEC.PITCH / 2;
      return [
        Math.round(e.point.x / snapStep) * snapStep,
        Number((part.y - newB.h + layerOffset).toFixed(2)),
        Math.round(e.point.z / snapStep) * snapStep
      ];
    }
    // Side face -> flush side-to-side stud alignment
    const snapStep = LEGO_SPEC.PITCH / 2;
    return [
      Math.round((e.point.x + n.x * (newB.w / 2)) / snapStep) * snapStep,
      Number((part.y + layerOffset).toFixed(2)),
      Math.round((e.point.z + n.z * (newB.d / 2)) / snapStep) * snapStep
    ];
  };

  return (
    <group
      position={[part.x, part.y, part.z]}
      rotation={[0, part.rot || 0, 0]}
      onPointerMove={(e) => {
        if (!isGhost && mode === 'build' && onHoverSnap) {
          e.stopPropagation();
          onHoverSnap(computeAdjacentSnap(e));
        }
      }}
      onClick={(e) => {
        if (isGhost) return;
        e.stopPropagation();
        if (mode === 'break' && onRemove) {
          onRemove(part.id);
        } else if (mode === 'eyedropper' && onPickEyedropper) {
          onPickEyedropper(part);
        } else if (mode === 'build' && onClickPiece) {
          const [sx, sy, sz] = computeAdjacentSnap(e);
          onClickPiece(sx, sy, sz);
        }
      }}
    >
      {/* Special Architectural Assemblies (Window, Door, Fence, Lamp) */}
      {spec.kind === 'window' ? (
        <group>
          <mesh geometry={getChamferedBrickGeo(w, 0.14, d)} position={[0, 0, 0]} castShadow={!isGhost} receiveShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(w, 0.14, d)} position={[0, h - 0.14, 0]} castShadow={!isGhost} receiveShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(0.11, h - 0.24, d)} position={[-(w / 2) + 0.06, 0.12, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(0.11, h - 0.24, d)} position={[(w / 2) - 0.06, 0.12, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          {/* Window Cross Mullions */}
          <mesh position={[0, h / 2, 0]}><boxGeometry args={[w - 0.20, 0.036, 0.05]} /><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.036, h - 0.26, 0.05]} /><meshPhysicalMaterial {...matProps} /></mesh>
          {/* Translucent Glass Pane */}
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w - 0.22, h - 0.28, 0.03]} />
            <meshPhysicalMaterial color="#8AD8F5" transparent opacity={isGhost ? 0.3 : 0.42} roughness={0.04} ior={1.58} clearcoat={1} />
          </mesh>
        </group>
      ) : spec.kind === 'door' ? (
        <group>
          <mesh geometry={getChamferedBrickGeo(w, 0.12, d)} position={[0, 0, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(w, 0.16, d)} position={[0, h - 0.16, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(0.14, h - 0.24, d)} position={[-(w / 2) + 0.075, 0.10, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(0.14, h - 0.24, d)} position={[(w / 2) - 0.075, 0.10, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          {/* Recessed Panel Door Leaf + Trans-Clear Upper Window + Brass Knob */}
          <mesh position={[0, (h - 0.28) * 0.30 + 0.12, 0]} castShadow={!isGhost}>
            <boxGeometry args={[w - 0.32, (h - 0.28) * 0.54, 0.09]} />
            <meshPhysicalMaterial color="#582A12" roughness={0.18} clearcoat={0.85} ior={1.54} transparent={isGhost} opacity={isGhost ? 0.55 : 1} />
          </mesh>
          <mesh position={[0, (h - 0.28) * 0.76 + 0.12, 0]}>
            <boxGeometry args={[w - 0.34, (h - 0.28) * 0.38, 0.04]} />
            <meshPhysicalMaterial color="#BAE6FD" transparent opacity={isGhost ? 0.3 : 0.46} roughness={0.05} clearcoat={1} />
          </mesh>
          <mesh position={[(w / 2) - 0.26, h * 0.45, 0.08]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshPhysicalMaterial color="#F2CD37" metalness={0.75} roughness={0.18} />
          </mesh>
        </group>
      ) : spec.kind === 'fence' ? (
        <group>
          <mesh geometry={getChamferedBrickGeo(w, 0.10, d * 0.72)} position={[0, 0, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(w, 0.10, d * 0.72)} position={[0, h - 0.10, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          {[-0.75, -0.25, 0.25, 0.75].map((fx, fi) => (
            <mesh key={fi} position={[fx, h / 2, 0]} castShadow={!isGhost}>
              <boxGeometry args={[0.10, h - 0.14, 0.12]} />
              <meshPhysicalMaterial {...matProps} />
            </mesh>
          ))}
        </group>
      ) : spec.kind === 'lamp' ? (
        <group>
          <mesh geometry={bodyGeo} castShadow={!isGhost} receiveShadow={!isGhost}>
            <meshPhysicalMaterial
              color={color}
              emissive={color}
              emissiveIntensity={isGhost ? 0.4 : 1.65}
              transparent
              opacity={isGhost ? 0.55 : 0.86}
              roughness={0.06}
              clearcoat={1}
            />
          </mesh>
          {!isGhost && <pointLight position={[0, h * 0.6, 0]} intensity={1.8} distance={7.5} color={color} />}
        </group>
      ) : (
        <mesh geometry={bodyGeo} castShadow={!isGhost} receiveShadow={!isGhost}>
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      )}

      {/* Underside Anti-Stud Clutch Tubes for Authentic Translucent Bricks */}
      {tubeGeo && tubeCoords.map(([tx, tz], ti) => (
        <mesh key={`tb_${ti}`} geometry={tubeGeo} position={[tx, 0.02, tz]}>
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      ))}

      {/* Precision Beveled Top Studs (Shared Singleton Geometry) */}
      {studCoords.map(([sx, sz], si) => (
        <mesh key={si} geometry={studGeo} position={[sx, h - 0.004, sz]} castShadow={!isGhost} receiveShadow={!isGhost}>
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      ))}
    </group>
  );
}

// =====================================================================
// 7. Crisp Vector SVG Preview Icons for Brick Studio Palette UI
// =====================================================================
export function LegoPartIconSvg({ shapeId, color = '#C91A09' }) {
  const spec = ULTRA_SHAPE_MAP[shapeId] || ULTRA_LEGO_SHAPES[0];
  const fill = color || '#C91A09';
  return (
    <svg viewBox="0 0 36 28" className="w-7 h-5 shrink-0 drop-shadow-xs">
      {spec.kind === 'slope45' ? (
        <>
          <polygon points="4,24 32,24 14,8 4,8" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
          <rect x="6" y="4" width="6" height="4" rx="1" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="0.9" />
        </>
      ) : spec.kind === 'slope_inv' ? (
        <>
          <polygon points="4,8 32,8 32,12 14,24 4,24" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
          <rect x="7" y="4" width="6" height="4" rx="1" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="0.9" />
          <rect x="21" y="4" width="6" height="4" rx="1" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="0.9" />
        </>
      ) : spec.kind === 'curved' ? (
        <path d="M4,24 L32,24 L32,20 Q20,8 4,9 Z" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      ) : spec.kind === 'corner_slope' ? (
        <>
          <polygon points="4,24 32,24 24,10 10,8 4,14" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
          <rect x="11" y="4" width="6" height="4" rx="1" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="0.9" />
        </>
      ) : spec.kind === 'arch' ? (
        <>
          <path d="M3,24 L3,9 L33,9 L33,24 L26,24 L26,18 A8,8 0 0,0 10,18 L10,24 Z" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
          <rect x="6" y="5" width="5" height="4" rx="1" fill={fill} />
          <rect x="15.5" y="5" width="5" height="4" rx="1" fill={fill} />
          <rect x="25" y="5" width="5" height="4" rx="1" fill={fill} />
        </>
      ) : spec.kind === 'round' || spec.kind === 'cylinder2x2' || spec.kind === 'lamp' ? (
        <>
          <rect x={spec.kind === 'cylinder2x2' ? 7 : 11} y="9" width={spec.kind === 'cylinder2x2' ? 22 : 14} height="15" rx="3" fill={fill} stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
          <rect x="14" y="5" width="8" height="4" rx="1" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="0.9" />
        </>
      ) : spec.kind === 'cone' ? (
        <>
          <polygon points="10,24 26,24 21,9 15,9" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" />
          <rect x="15.5" y="5" width="5" height="4" rx="1" fill={fill} />
        </>
      ) : spec.kind === 'window' || spec.kind === 'door' ? (
        <>
          <rect x="7" y="4" width="22" height="20" rx="1.5" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" />
          <rect x="11" y="8" width="14" height={spec.kind === 'door' ? 14 : 12} fill="#8AD8F5" fillOpacity="0.65" />
          <line x1="18" y1="8" x2="18" y2="20" stroke={fill} strokeWidth="1.4" />
        </>
      ) : spec.kind === 'fence' ? (
        <>
          <rect x="4" y="9" width="28" height="3" fill={fill} />
          <rect x="4" y="21" width="28" height="3" fill={fill} />
          <rect x="6" y="12" width="3.5" height="9" fill={fill} />
          <rect x="14" y="12" width="3.5" height="9" fill={fill} />
          <rect x="22" y="12" width="3.5" height="9" fill={fill} />
          <rect x="28" y="12" width="3" height="9" fill={fill} />
        </>
      ) : (
        <>
          <rect
            x="4"
            y={spec.h <= 0.25 ? 16 : 10}
            width="28"
            height={spec.h <= 0.25 ? 8 : 14}
            rx="1.5"
            fill={fill}
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
          />
          {spec.studs && (
            spec.kind === 'jumper' ? (
              <rect x="14.5" y="12" width="7" height="4" rx="1" fill={fill} stroke="rgba(255,255,255,0.55)" strokeWidth="0.9" />
            ) : (
              <>
                <rect x="7" y={spec.h <= 0.25 ? 12 : 6} width="6" height="4" rx="1" fill={fill} stroke="rgba(255,255,255,0.55)" strokeWidth="0.9" />
                <rect x="23" y={spec.h <= 0.25 ? 12 : 6} width="6" height="4" rx="1" fill={fill} stroke="rgba(255,255,255,0.55)" strokeWidth="0.9" />
              </>
            )
          )}
        </>
      )}
    </svg>
  );
}

// =====================================================================
// 8. Safe WebGL Context-Loss Recovery Guard (Prevents Black Screen Crashes!)
// =====================================================================
export function SafeWebGLContextGuard({ onContextStatus }) {
  const { gl } = useThree();

  useEffect(() => {
    const dom = gl?.domElement;
    if (!dom) return undefined;

    const handleLost = (e) => {
      e.preventDefault();
      if (onContextStatus) onContextStatus('lost');
    };
    const handleRestored = () => {
      if (onContextStatus) onContextStatus('restored');
    };

    dom.addEventListener('webglcontextlost', handleLost, false);
    dom.addEventListener('webglcontextrestored', handleRestored, false);
    return () => {
      dom.removeEventListener('webglcontextlost', handleLost, false);
      dom.removeEventListener('webglcontextrestored', handleRestored, false);
    };
  }, [gl, onContextStatus]);

  return null;
}

export function WebGLRecoveryOverlay({ status, onReload }) {
  if (status !== 'lost') return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-slate-900 border border-amber-400/50 rounded-2xl p-5 text-white space-y-3 text-center shadow-2xl">
        <div className="text-sm font-black text-amber-300">3D 그래픽 엔진 복구 중</div>
        <p className="text-xs text-slate-300 leading-relaxed">
          브라우저 GPU 메모리가 잠시 초기화되었습니다. 아래 버튼을 누르면 작업 중인 브릭 데이터를 유지한 채 즉시 복구됩니다.
        </p>
        <button
          type="button"
          onClick={onReload}
          className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
        >
          3D 엔진 즉시 복구
        </button>
      </div>
    </div>
  );
}

// Hook helper for adaptive WebGL DPR without React churn
export function useSafeCanvasStatus() {
  const [ctxStatus, setCtxStatus] = useState('ok');
  const [canvasKey, setCanvasKey] = useState(0);
  const recover = () => {
    setCtxStatus('ok');
    setCanvasKey((k) => k + 1);
  };
  return { ctxStatus, setCtxStatus, canvasKey, recover };
}
