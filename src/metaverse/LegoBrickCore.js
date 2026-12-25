// src/metaverse/LegoBrickCore.js
// Collector-Grade LEGO CAD Geometry Core (Smooth Rounded Fillets · Opaque ABS & Crystal/Frosted Trans-PC PBR · Christmas Parts)
import React, { useMemo, useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

export const LEGO_SPEC = {
  PITCH: 0.50,
  SEAM_GAP: 0.0125,
  PLATE_H: 0.20,
  BRICK_H: 0.60,
  STUD_R: 0.15,
  STUD_H: 0.106,
  TUBE_OUT_R: 0.203,
  TUBE_IN_R: 0.150,
  BEVEL: 0.014,
  CORNER_R: 0.030,
  WALL_T: 0.075
};

export function dampAngleY(current, target, lambda, dt) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * Math.min(dt, 0.1)));
}

export const LEGO_FINISH_MODES = [
  { id: 'solid', label: '불투명 ABS', desc: '정품 유광 불투명 브릭 (IOR 1.54)' },
  { id: 'trans', label: '고투명 PC', desc: '내부 튜브가 비치는 크리스탈 투명 파츠 (IOR 1.58)' },
  { id: 'frost', label: '반투명 서리', desc: '얼음·눈·오팔 유리 느낌의 새틴 반투명 파츠' },
  { id: 'metal', label: '펄 메탈릭', desc: '골드·실버·크롬 광택 메탈릭 파츠' },
  { id: 'glow', label: '크리스마스 LED', desc: '은은하게 빛나는 성탄 야광/전구 파츠' }
];

export const OFFICIAL_LEGO_COLORS = [
  { id: 'bright_red', label: '크리스마스 레드', hex: '#C91A09', finish: 'solid' },
  { id: 'dark_red', label: '딥 버건디', hex: '#720E0F', finish: 'solid' },
  { id: 'bright_orange', label: '오렌지', hex: '#FE8A18', finish: 'solid' },
  { id: 'coral', label: '코랄', hex: '#FF698F', finish: 'solid' },
  { id: 'bright_yellow', label: '브라이트 옐로우', hex: '#F2CD37', finish: 'solid' },
  { id: 'lime', label: '라임', hex: '#BBE90B', finish: 'solid' },
  { id: 'bright_green', label: '브라이트 그린', hex: '#4B9F4A', finish: 'solid' },
  { id: 'dark_green', label: '크리스마스 트리 그린', hex: '#1B5E32', finish: 'solid' },
  { id: 'sand_green', label: '샌드 그린', hex: '#A0BCAC', finish: 'solid' },
  { id: 'medium_azure', label: '미디엄 애저', hex: '#36AEBF', finish: 'solid' },
  { id: 'dark_azure', label: '다크 애저', hex: '#078BC9', finish: 'solid' },
  { id: 'bright_blue', label: '브라이트 블루', hex: '#0055BF', finish: 'solid' },
  { id: 'dark_blue', label: '미드나잇 블루', hex: '#0A3463', finish: 'solid' },
  { id: 'magenta', label: '마젠타', hex: '#923978', finish: 'solid' },
  { id: 'bright_pink', label: '브라이트 핑크', hex: '#E4ADC8', finish: 'solid' },
  { id: 'white', label: '스노우 화이트', hex: '#F4F6F8', finish: 'solid' },
  { id: 'tan', label: '웜 베이지', hex: '#E4CD9E', finish: 'solid' },
  { id: 'dark_tan', label: '다크 탄', hex: '#958A73', finish: 'solid' },
  { id: 'reddish_brown', label: '진저브레드 브라운', hex: '#582A12', finish: 'solid' },
  { id: 'light_b_gray', label: '라이트 그레이', hex: '#A0A5A9', finish: 'solid' },
  { id: 'dark_b_gray', label: '다크 그레이', hex: '#6C6E68', finish: 'solid' },
  { id: 'black', label: '블랙', hex: '#1B2A34', finish: 'solid' },
  // Crystal Translucent PC (distinct hexes)
  { id: 'trans_clear', label: '고투명 클리어', hex: '#E8F6FF', finish: 'trans' },
  { id: 'trans_light_blue', label: '투명 아이스블루', hex: '#68C3E2', finish: 'trans' },
  { id: 'trans_yellow', label: '투명 골드옐로우', hex: '#F5CD2F', finish: 'trans' },
  { id: 'trans_orange', label: '투명 앰버오렌지', hex: '#F08F1C', finish: 'trans' },
  { id: 'trans_neon_green', label: '투명 에메랄드', hex: '#34D399', finish: 'trans' },
  { id: 'trans_red', label: '투명 루비레드', hex: '#E11D48', finish: 'trans' },
  { id: 'trans_purple', label: '투명 아메시스트', hex: '#A855F7', finish: 'trans' },
  // Frosted Satin
  { id: 'frost_ice', label: '서리 아이스화이트', hex: '#DDF2FD', finish: 'frost' },
  { id: 'frost_mint', label: '서리 민트크리스탈', hex: '#A7F3D0', finish: 'frost' },
  { id: 'frost_pink', label: '서리 로즈오팔', hex: '#FBCFE8', finish: 'frost' },
  // Pearl Metallic
  { id: 'pearl_gold', label: '펄 골드', hex: '#D4A037', finish: 'metal' },
  { id: 'flat_silver', label: '플랫 실버', hex: '#B8C0CC', finish: 'metal' },
  // Christmas LED Glow
  { id: 'glow_warm', label: '성탄 웜 LED', hex: '#FDE047', finish: 'glow' },
  { id: 'glow_ruby', label: '성탄 루비 LED', hex: '#FB7185', finish: 'glow' }
];

export const OFFICIAL_COLOR_MAP = OFFICIAL_LEGO_COLORS.reduce((acc, c) => {
  acc[c.id] = c;
  if (!acc[c.hex.toUpperCase()]) acc[c.hex.toUpperCase()] = c;
  return acc;
}, {});

export const LEGO_PART_CATEGORIES = [
  { id: 'all', label: '전체' },
  { id: 'brick', label: '기본 브릭' },
  { id: 'plate', label: '플레이트·라운드' },
  { id: 'slope', label: '곡면·지붕' },
  { id: 'arch', label: '아치·돔·크리스탈' },
  { id: 'arch_elem', label: '창문·문·소품' },
  { id: 'christmas', label: '🎄 크리스마스' }
];

export const ULTRA_LEGO_SHAPES = [
  { id: 'brick_1x1', cat: 'brick', label: '1×1 브릭', partNo: '3005', sx: 1, sz: 1, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_1x2', cat: 'brick', label: '1×2 브릭', partNo: '3004', sx: 1, sz: 2, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_1x3', cat: 'brick', label: '1×3 브릭', partNo: '3622', sx: 1, sz: 3, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_1x4', cat: 'brick', label: '1×4 브릭', partNo: '3010', sx: 1, sz: 4, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_2x2', cat: 'brick', label: '2×2 브릭', partNo: '3003', sx: 2, sz: 2, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_2x3', cat: 'brick', label: '2×3 브릭', partNo: '3002', sx: 2, sz: 3, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_2x4', cat: 'brick', label: '2×4 브릭', partNo: '3001', sx: 2, sz: 4, h: 0.60, studs: true, kind: 'box' },
  { id: 'brick_2x6', cat: 'brick', label: '2×6 브릭', partNo: '2456', sx: 2, sz: 6, h: 0.60, studs: true, kind: 'box' },

  { id: 'plate_1x2', cat: 'plate', label: '1×2 플레이트', partNo: '3023', sx: 1, sz: 2, h: 0.20, studs: true, kind: 'box' },
  { id: 'plate_2x2', cat: 'plate', label: '2×2 플레이트', partNo: '3022', sx: 2, sz: 2, h: 0.20, studs: true, kind: 'box' },
  { id: 'plate_2x4', cat: 'plate', label: '2×4 플레이트', partNo: '3020', sx: 2, sz: 4, h: 0.20, studs: true, kind: 'box' },
  { id: 'plate_4x4', cat: 'plate', label: '4×4 베이스판', partNo: '3031', sx: 4, sz: 4, h: 0.20, studs: true, kind: 'box' },
  { id: 'tile_1x2', cat: 'plate', label: '1×2 타일', partNo: '3069', sx: 1, sz: 2, h: 0.20, studs: false, kind: 'tile' },
  { id: 'tile_2x2', cat: 'plate', label: '2×2 타일', partNo: '3068', sx: 2, sz: 2, h: 0.20, studs: false, kind: 'tile' },
  { id: 'jumper_1x2', cat: 'plate', label: '1×2 점퍼판', partNo: '15573', sx: 1, sz: 2, h: 0.20, studs: true, kind: 'jumper' },
  { id: 'round_plate_1x1', cat: 'plate', label: '1×1 원형플레이트', partNo: '4073', sx: 1, sz: 1, h: 0.20, studs: true, kind: 'round' },
  { id: 'round_tile_2x2', cat: 'plate', label: '2×2 원형타일', partNo: '14769', sx: 2, sz: 2, h: 0.20, studs: false, kind: 'cylinder2x2' },
  { id: 'quarter_round_2x2', cat: 'plate', label: '2×2 부채꼴라운드', partNo: '25269', sx: 2, sz: 2, h: 0.20, studs: false, kind: 'quarter_round' },

  { id: 'cheese_slope_1x1', cat: 'slope', label: '1×1 치즈슬로프', partNo: '54200', sx: 1, sz: 1, h: 0.40, studs: false, kind: 'cheese' },
  { id: 'curved_slope_1x2', cat: 'slope', label: '1×2 곡면슬로프', partNo: '11477', sx: 1, sz: 2, h: 0.40, studs: false, kind: 'curved' },
  { id: 'curved_2x2', cat: 'slope', label: '2×2 곡면슬로프', partNo: '15068', sx: 2, sz: 2, h: 0.40, studs: false, kind: 'curved' },
  { id: 'curved_slope_2x4', cat: 'slope', label: '2×4 대형곡면', partNo: '93606', sx: 2, sz: 4, h: 0.60, studs: false, kind: 'curved' },
  { id: 'slope_1x2', cat: 'slope', label: '1×2 45°지붕', partNo: '3040', sx: 1, sz: 2, h: 0.60, studs: true, kind: 'slope45' },
  { id: 'slope_2x2', cat: 'slope', label: '2×2 45°지붕', partNo: '3039', sx: 2, sz: 2, h: 0.60, studs: true, kind: 'slope45' },
  { id: 'slope_corner_2x2', cat: 'slope', label: '2×2 코너지붕', partNo: '3045', sx: 2, sz: 2, h: 0.60, studs: true, kind: 'corner_slope' },
  { id: 'slope_inv_1x2', cat: 'slope', label: '1×2 역경사', partNo: '3665', sx: 1, sz: 2, h: 0.60, studs: true, kind: 'slope_inv' },

  { id: 'arch_1x4', cat: 'arch', label: '1×4 아치', partNo: '3659', sx: 4, sz: 1, h: 0.60, studs: true, kind: 'arch' },
  { id: 'round_1x1', cat: 'arch', label: '1×1 원통', partNo: '3062', sx: 1, sz: 1, h: 0.60, studs: true, kind: 'round' },
  { id: 'cylinder_2x2', cat: 'arch', label: '2×2 둥근기둥', partNo: '3941', sx: 2, sz: 2, h: 0.60, studs: true, kind: 'cylinder2x2' },
  { id: 'dome_2x2', cat: 'arch', label: '2×2 반구 돔', partNo: '553b', sx: 2, sz: 2, h: 0.56, studs: false, kind: 'dome' },
  { id: 'cone_1x1', cat: 'arch', label: '1×1 원뿔', partNo: '4589', sx: 1, sz: 1, h: 0.60, studs: true, kind: 'cone' },
  { id: 'crystal_gem_1x1', cat: 'arch', label: '1×1 크리스탈', partNo: '30153', sx: 1, sz: 1, h: 0.62, studs: false, kind: 'crystal' },

  { id: 'window_1x2', cat: 'arch_elem', label: '1×2 유리창', partNo: '60592', sx: 2, sz: 1, h: 1.20, studs: true, kind: 'window' },
  { id: 'door_1x4', cat: 'arch_elem', label: '1×4 출입문', partNo: '60596', sx: 4, sz: 1, h: 1.80, studs: true, kind: 'door' },
  { id: 'fence_1x4', cat: 'arch_elem', label: '1×4 울타리', partNo: '3633', sx: 4, sz: 1, h: 0.60, studs: true, kind: 'fence' },
  { id: 'lamp_1x1', cat: 'arch_elem', label: '1×1 LED등', partNo: '3062L', sx: 1, sz: 1, h: 0.60, studs: true, kind: 'lamp' },

  { id: 'xmas_tree_brick', cat: 'christmas', label: '🎄 미니 트리', partNo: '3471X', sx: 2, sz: 2, h: 1.40, studs: false, kind: 'xmas_tree' },
  { id: 'xmas_gift_brick', cat: 'christmas', label: '🎁 리본 선물', partNo: '3003G', sx: 2, sz: 2, h: 0.64, studs: false, kind: 'xmas_gift' },
  { id: 'trans_globe_2x2', cat: 'christmas', label: '❄️ 스노우글로브', partNo: '553SG', sx: 2, sz: 2, h: 0.88, studs: false, kind: 'snowglobe' }
];

export const ULTRA_SHAPE_MAP = ULTRA_LEGO_SHAPES.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {});

export const LEGO_BLUEPRINTS = [
  {
    id: 'bp_xmas_tree_plaza',
    label: '🎄 성탄 트리 & 선물 광장',
    desc: '눈 덮인 플레이트 + 대형 레고 트리 + 투명 크리스탈 등 + 선물상자',
    parts: [
      { shape: 'plate_4x4', color: '#F4F6F8', finish: 'solid', dx: 0, dy: 0, dz: 0, rot: 0 },
      { shape: 'xmas_tree_brick', color: '#1B5E32', finish: 'solid', dx: 0, dy: 0.20, dz: 0, rot: 0 },
      { shape: 'xmas_gift_brick', color: '#C91A09', finish: 'solid', dx: -0.75, dy: 0.20, dz: 0.75, rot: 0 },
      { shape: 'xmas_gift_brick', color: '#0055BF', finish: 'solid', dx: 0.75, dy: 0.20, dz: 0.75, rot: 0 },
      { shape: 'trans_globe_2x2', color: '#E8F6FF', finish: 'trans', dx: 0.75, dy: 0.20, dz: -0.75, rot: 0 },
      { shape: 'lamp_1x1', color: '#FDE047', finish: 'glow', dx: -0.75, dy: 0.20, dz: -0.75, rot: 0 }
    ]
  },
  {
    id: 'bp_xmas_hearth',
    label: '🔥 크리스마스 산타 벽난로',
    desc: '붉은 벽돌 굴뚝 + 투명 불꽃 크리스탈 + 눈 덮인 선반',
    parts: [
      { shape: 'plate_2x4', color: '#6C6E68', finish: 'solid', dx: 0, dy: 0, dz: 0, rot: Math.PI / 2 },
      { shape: 'brick_1x1', color: '#720E0F', finish: 'solid', dx: -0.75, dy: 0.20, dz: 0, rot: 0 },
      { shape: 'brick_1x1', color: '#720E0F', finish: 'solid', dx: 0.75, dy: 0.20, dz: 0, rot: 0 },
      { shape: 'crystal_gem_1x1', color: '#F08F1C', finish: 'glow', dx: 0, dy: 0.20, dz: 0, rot: 0 },
      { shape: 'arch_1x4', color: '#720E0F', finish: 'solid', dx: 0, dy: 0.80, dz: 0, rot: 0 },
      { shape: 'tile_1x2', color: '#F4F6F8', finish: 'solid', dx: -0.5, dy: 1.40, dz: 0, rot: Math.PI / 2 },
      { shape: 'tile_1x2', color: '#F4F6F8', finish: 'solid', dx: 0.5, dy: 1.40, dz: 0, rot: Math.PI / 2 },
      { shape: 'xmas_gift_brick', color: '#1B5E32', finish: 'solid', dx: 0, dy: 1.60, dz: 0, rot: 0 }
    ]
  },
  {
    id: 'bp_mini_chapel',
    label: '미니 브릭 예배당',
    desc: '화이트 벽면 + 레드 지붕 + 유리창 + 황금 십자가',
    parts: [
      { shape: 'plate_4x4', color: '#A0A5A9', dx: 0, dy: 0, dz: 0, rot: 0 },
      { shape: 'brick_1x4', color: '#F4F6F8', dx: 0, dy: 0.20, dz: -0.75, rot: Math.PI / 2 },
      { shape: 'window_1x2', color: '#582A12', dx: -0.75, dy: 0.20, dz: 0, rot: Math.PI / 2 },
      { shape: 'window_1x2', color: '#582A12', dx: 0.75, dy: 0.20, dz: 0, rot: Math.PI / 2 },
      { shape: 'arch_1x4', color: '#E4CD9E', dx: 0, dy: 0.20, dz: 0.75, rot: 0 },
      { shape: 'brick_1x4', color: '#F4F6F8', dx: 0, dy: 0.80, dz: -0.75, rot: Math.PI / 2 },
      { shape: 'brick_1x4', color: '#F4F6F8', dx: 0, dy: 0.80, dz: 0.75, rot: Math.PI / 2 },
      { shape: 'slope_2x2', color: '#C91A09', dx: -0.5, dy: 1.40, dz: -0.5, rot: Math.PI / 2 },
      { shape: 'slope_2x2', color: '#C91A09', dx: -0.5, dy: 1.40, dz: 0.5, rot: Math.PI / 2 },
      { shape: 'slope_2x2', color: '#C91A09', dx: 0.5, dy: 1.40, dz: -0.5, rot: -Math.PI / 2 },
      { shape: 'slope_2x2', color: '#C91A09', dx: 0.5, dy: 1.40, dz: 0.5, rot: -Math.PI / 2 },
      { shape: 'brick_1x1', color: '#F4F6F8', dx: 0, dy: 2.00, dz: 0, rot: 0 },
      { shape: 'round_1x1', color: '#D4A037', finish: 'metal', dx: 0, dy: 2.60, dz: 0, rot: 0 },
      { shape: 'plate_1x2', color: '#D4A037', finish: 'metal', dx: 0, dy: 3.00, dz: 0, rot: Math.PI / 2 }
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
      { shape: 'lamp_1x1', color: '#FDE047', finish: 'glow', dx: -0.75, dy: 2.00, dz: 0, rot: 0 },
      { shape: 'lamp_1x1', color: '#FDE047', finish: 'glow', dx: 0.75, dy: 2.00, dz: 0, rot: 0 },
      { shape: 'tile_1x2', color: '#1B5E32', dx: 0, dy: 2.00, dz: 0, rot: Math.PI / 2 }
    ]
  },
  {
    id: 'bp_glow_pillar',
    label: '❄️ 아이스 크리스탈 등대',
    desc: '2×2 둥근 기둥 + 고투명 아이스블루 + 반구 돔',
    parts: [
      { shape: 'round_tile_2x2', color: '#F4F6F8', finish: 'solid', dx: 0, dy: 0, dz: 0, rot: 0 },
      { shape: 'cylinder_2x2', color: '#68C3E2', finish: 'trans', dx: 0, dy: 0.20, dz: 0, rot: 0 },
      { shape: 'cylinder_2x2', color: '#DDF2FD', finish: 'frost', dx: 0, dy: 0.80, dz: 0, rot: 0 },
      { shape: 'cylinder_2x2', color: '#68C3E2', finish: 'trans', dx: 0, dy: 1.40, dz: 0, rot: 0 },
      { shape: 'lamp_1x1', color: '#FDE047', finish: 'glow', dx: 0, dy: 2.00, dz: 0, rot: 0 },
      { shape: 'dome_2x2', color: '#E8F6FF', finish: 'trans', dx: 0, dy: 2.60, dz: 0, rot: 0 }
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
    w, d, h,
    minX: part.x - w / 2,
    maxX: part.x + w / 2,
    minY: part.y,
    maxY: part.y + h,
    minZ: part.z - d / 2,
    maxZ: part.z + d / 2
  };
}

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
    const v = 226 + ((i * 73 + (i >> 3) * 19) % 22);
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
      opacity: 0.58,
      roughness: 0.04,
      metalness: 0.02,
      ior: 1.58,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 0.96,
      envMapIntensity: 1.65,
      depthWrite: false
    };
  }

  if (finish === 'frost') {
    return {
      color,
      transparent: true,
      opacity: 0.80,
      roughness: 0.28,
      metalness: 0.02,
      ior: 1.52,
      clearcoat: 0.68,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.35
    };
  }

  if (finish === 'glow') {
    return {
      color,
      emissive: color,
      emissiveIntensity: 1.55,
      transparent: true,
      opacity: 0.88,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05
    };
  }

  if (finish === 'metal') {
    return {
      color,
      roughness: 0.16,
      metalness: 0.82,
      clearcoat: 0.92,
      clearcoatRoughness: 0.10,
      envMapIntensity: 1.45
    };
  }

  return {
    color,
    roughness: 0.138,
    metalness: 0.0,
    ior: 1.54,
    clearcoat: 0.92,
    clearcoatRoughness: 0.085,
    reflectivity: 0.68,
    envMapIntensity: 1.2,
    roughnessMap: getAbsMicroRoughnessTexture()
  };
}

const _geoCache = new Map();

function makeRoundedRectShape(hw, hd, r) {
  const cr = Math.min(r, hw * 0.45, hd * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hd);
  s.lineTo(hw - cr, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + cr);
  s.lineTo(hw, hd - cr);
  s.quadraticCurveTo(hw, hd, hw - cr, hd);
  s.lineTo(-hw + cr, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - cr);
  s.lineTo(-hw, -hd + cr);
  s.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
  return s;
}

export function getBeveledLegoStudGeo() {
  if (_geoCache.has('__stud__')) return _geoCache.get('__stud__');
  const r = LEGO_SPEC.STUD_R;
  const h = LEGO_SPEC.STUD_H;
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(r, 0),
    new THREE.Vector2(r, h - 0.018),
    new THREE.Vector2(r - 0.018, h),
    new THREE.Vector2(r * 0.56, h),
    new THREE.Vector2(r * 0.54, h + 0.007),
    new THREE.Vector2(0.001, h + 0.007)
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  _geoCache.set('__stud__', geo);
  return geo;
}

export function getClutchTubeGeo(height = 0.48) {
  const key = `__tube_${height.toFixed(2)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, LEGO_SPEC.TUBE_OUT_R, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, LEGO_SPEC.TUBE_IN_R, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 18 });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getChamferedBrickGeo(w, h, d, isTile = false) {
  const key = `box_r_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${isTile ? 1 : 0}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const bw = Math.max(0.08, w - LEGO_SPEC.SEAM_GAP);
  const bd = Math.max(0.08, d - LEGO_SPEC.SEAM_GAP);
  const bh = Math.max(0.06, h - 0.004);
  const bev = isTile ? 0.018 : LEGO_SPEC.BEVEL;
  const hw = bw / 2 - bev;
  const hd = bd / 2 - bev;
  const shape = makeRoundedRectShape(hw, hd, isTile ? 0.036 : LEGO_SPEC.CORNER_R);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, bh - bev * 2),
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 3,
    curveSegments: 8,
    steps: 1
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bev, 0);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getQuarterRoundGeo(w, h) {
  const key = `qround_${w.toFixed(3)}_${h.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const rad = w - LEGO_SPEC.SEAM_GAP - 0.02;
  const off = rad / 2;
  const s = new THREE.Shape();
  s.moveTo(-off, -off);
  s.lineTo(off, -off);
  s.absarc(-off, -off, rad, 0, Math.PI / 2, false);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.04, h - 0.03),
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3,
    curveSegments: 22
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.015, 0);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getDomeBrickGeo(r, h) {
  const key = `dome_${r.toFixed(3)}_${h.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const pts = [new THREE.Vector2(0.001, 0), new THREE.Vector2(r, 0), new THREE.Vector2(r, h * 0.25)];
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * r), h * 0.25 + Math.sin(a) * (h * 0.75)));
  }
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getCrystalGemGeo(r = 0.20, h = 0.62) {
  const key = `crystal_${r.toFixed(3)}_${h.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(r * 0.62, 0),
    new THREE.Vector2(r, h * 0.36),
    new THREE.Vector2(r * 0.78, h * 0.74),
    new THREE.Vector2(0.001, h)
  ];
  const geo = new THREE.LatheGeometry(pts, 6);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

export function getCheeseSlopeGeo(w, h, d) {
  const key = `cheese_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  const bw = w - LEGO_SPEC.SEAM_GAP;
  const bd = d - LEGO_SPEC.SEAM_GAP;
  const bev = 0.012;
  const shape = new THREE.Shape();
  shape.moveTo(-bd / 2, 0);
  shape.lineTo(bd / 2, 0);
  shape.lineTo(bd / 2, 0.06);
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
    bevelSegments: 3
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
    bevelSegments: 3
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
  shape.lineTo(bd / 2, h * 0.18);
  shape.bezierCurveTo(bd * 0.25, h * 0.78, -bd * 0.10, h, -bd * 0.42, h);
  shape.lineTo(-bd / 2, h);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, bw - bev * 2),
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 3,
    curveSegments: 16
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
  const positions = new Float32Array([
    -hw, 0, -hd,  hw, 0, -hd,  hw, 0, hd,
    -hw, 0, -hd,  hw, 0, hd,  -hw, 0, hd,
    -hw, h, -hd,  0, h, -hd,   0, h, 0,
    -hw, h, -hd,  0, h, 0,    -hw, h, 0,
    -hw, 0, -hd,  -hw, h, -hd,  0, h, -hd,
    -hw, 0, -hd,   0, h, -hd,   hw, lip, -hd,
    -hw, 0, -hd,   hw, lip, -hd, hw, 0, -hd,
    -hw, 0, -hd,  -hw, 0, hd,   -hw, lip, hd,
    -hw, 0, -hd,  -hw, lip, hd, -hw, h, 0,
    -hw, 0, -hd,  -hw, h, 0,    -hw, h, -hd,
    -hw, 0, hd,   hw, 0, hd,   hw, lip, hd,
    -hw, 0, hd,   hw, lip, hd, -hw, lip, hd,
     hw, 0, -hd,  hw, lip, -hd, hw, lip, hd,
     hw, 0, -hd,  hw, lip, hd,  hw, 0, hd,
    -hw, h, 0,   -hw, lip, hd,  hw, lip, hd,
    -hw, h, 0,    hw, lip, hd,  0, h, 0,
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
    bevelSegments: 3,
    curveSegments: 20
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
    new THREE.Vector2(r - 0.015, 0),
    new THREE.Vector2(r, 0.016),
    new THREE.Vector2(r, h - 0.016),
    new THREE.Vector2(r - 0.015, h),
    new THREE.Vector2(0.001, h)
  ];
  const geo = new THREE.LatheGeometry(pts, 26);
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
    new THREE.Vector2(rTop - 0.012, h),
    new THREE.Vector2(0.001, h)
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  _geoCache.set(key, geo);
  return geo;
}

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
  const spec = ULTRA_SHAPE_MAP[part.shape] || ULTRA_LEGO_SHAPES[6];
  const color = part.color || '#C91A09';
  const finishMeta = OFFICIAL_COLOR_MAP[String(color).toUpperCase()];
  const resolvedFinish = part.finish || finishMeta?.finish || 'solid';
  const isTrans = resolvedFinish === 'trans' || resolvedFinish === 'frost';
  const w = spec.sx * LEGO_SPEC.PITCH;
  const d = spec.sz * LEGO_SPEC.PITCH;
  const h = spec.h;

  const matProps = useMemo(
    () => getLegoMaterialProps(color, resolvedFinish, isGhost, isGhostValid),
    [color, resolvedFinish, isGhost, isGhostValid]
  );

  const studGeo = useMemo(() => getBeveledLegoStudGeo(), []);
  const bodyGeo = useMemo(() => {
    switch (spec.kind) {
      case 'slope45': return getSlope45Geo(w, h, d);
      case 'slope_inv': return getInvertedSlopeGeo(w, h, d);
      case 'curved': return getCurvedSlopeGeo(w, h, d);
      case 'cheese': return getCheeseSlopeGeo(w, h, d);
      case 'corner_slope': return getCornerSlopeGeo(w, h, d);
      case 'arch': return getArchGeo(w, h, d);
      case 'quarter_round': return getQuarterRoundGeo(w, h);
      case 'round':
      case 'lamp': return getRoundBrickGeo(LEGO_SPEC.PITCH * 0.48, h);
      case 'cylinder2x2': return getRoundBrickGeo(LEGO_SPEC.PITCH * 0.98, h);
      case 'dome': return getDomeBrickGeo(LEGO_SPEC.PITCH * 0.97, h);
      case 'cone': return getConeBrickGeo(LEGO_SPEC.PITCH * 0.48, LEGO_SPEC.STUD_R * 1.15, h);
      case 'crystal': return getCrystalGemGeo(LEGO_SPEC.PITCH * 0.42, h);
      default: return getChamferedBrickGeo(w, h, d, spec.kind === 'tile');
    }
  }, [spec.kind, w, h, d]);

  const studCoords = useMemo(() => {
    if (!spec.studs) return [];
    const list = [];
    if (spec.kind === 'jumper' || spec.kind === 'round' || spec.kind === 'cone' || spec.kind === 'lamp') return [[0, 0]];
    if (spec.kind === 'slope45') {
      for (let ix = 0; ix < spec.sx; ix++) list.push([-(w / 2) + LEGO_SPEC.PITCH / 2 + ix * LEGO_SPEC.PITCH, -(d / 2) + LEGO_SPEC.PITCH / 2]);
      return list;
    }
    if (spec.kind === 'corner_slope') return [[-(w / 2) + LEGO_SPEC.PITCH / 2, -(d / 2) + LEGO_SPEC.PITCH / 2]];
    for (let ix = 0; ix < spec.sx; ix++) {
      for (let iz = 0; iz < spec.sz; iz++) {
        list.push([-(w / 2) + LEGO_SPEC.PITCH / 2 + ix * LEGO_SPEC.PITCH, -(d / 2) + LEGO_SPEC.PITCH / 2 + iz * LEGO_SPEC.PITCH]);
      }
    }
    return list;
  }, [spec.sx, spec.sz, spec.studs, spec.kind, w, d]);

  const tubeCoords = useMemo(() => {
    if (!isTrans || spec.sx < 2 || spec.sz < 2 || spec.kind !== 'box') return [];
    const list = [];
    for (let ix = 0; ix < spec.sx - 1; ix++) {
      for (let iz = 0; iz < spec.sz - 1; iz++) {
        list.push([-(w / 2) + LEGO_SPEC.PITCH * (ix + 1), -(d / 2) + LEGO_SPEC.PITCH * (iz + 1)]);
      }
    }
    return list;
  }, [isTrans, spec.sx, spec.sz, spec.kind, w, d]);

  const tubeGeo = useMemo(() => (tubeCoords.length > 0 ? getClutchTubeGeo(Math.max(0.12, h - 0.08)) : null), [tubeCoords.length, h]);

  const computeAdjacentSnap = (e) => {
    const n = e.face?.normal
      ? e.face.normal.clone().transformDirection(e.object.matrixWorld).normalize()
      : new THREE.Vector3(0, 1, 0);
    const newB = getUltraPieceBounds({ shape: selectedShape, x: 0, y: 0, z: 0, rot: propRot });
    const snapStep = LEGO_SPEC.PITCH / 2;
    if (n.y > 0.55) {
      return [Math.round(e.point.x / snapStep) * snapStep, Number((part.y + h + layerOffset).toFixed(2)), Math.round(e.point.z / snapStep) * snapStep];
    }
    if (n.y < -0.55) {
      return [Math.round(e.point.x / snapStep) * snapStep, Number((part.y - newB.h + layerOffset).toFixed(2)), Math.round(e.point.z / snapStep) * snapStep];
    }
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
        if (mode === 'break' && onRemove) onRemove(part.id);
        else if (mode === 'eyedropper' && onPickEyedropper) onPickEyedropper(part);
        else if (mode === 'build' && onClickPiece) {
          const [sx, sy, sz] = computeAdjacentSnap(e);
          onClickPiece(sx, sy, sz);
        }
      }}
    >
      {spec.kind === 'window' ? (
        <group>
          <mesh geometry={getChamferedBrickGeo(w, 0.14, d)} position={[0, 0, 0]} castShadow={!isGhost} receiveShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(w, 0.14, d)} position={[0, h - 0.14, 0]} castShadow={!isGhost} receiveShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(0.11, h - 0.24, d)} position={[-(w / 2) + 0.06, 0.12, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(0.11, h - 0.24, d)} position={[(w / 2) - 0.06, 0.12, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh position={[0, h / 2, 0]}><boxGeometry args={[w - 0.20, 0.036, 0.05]} /><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.036, h - 0.26, 0.05]} /><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh position={[0, h / 2, 0]}><boxGeometry args={[w - 0.22, h - 0.28, 0.03]} /><meshPhysicalMaterial color="#8AD8F5" transparent opacity={isGhost ? 0.3 : 0.42} roughness={0.04} ior={1.58} clearcoat={1} /></mesh>
        </group>
      ) : spec.kind === 'door' ? (
        <group>
          <mesh geometry={getChamferedBrickGeo(w, 0.12, d)} position={[0, 0, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(w, 0.16, d)} position={[0, h - 0.16, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(0.14, h - 0.24, d)} position={[-(w / 2) + 0.075, 0.10, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(0.14, h - 0.24, d)} position={[(w / 2) - 0.075, 0.10, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh position={[0, (h - 0.28) * 0.30 + 0.12, 0]} castShadow={!isGhost}><boxGeometry args={[w - 0.32, (h - 0.28) * 0.54, 0.09]} /><meshPhysicalMaterial color="#582A12" roughness={0.18} clearcoat={0.85} ior={1.54} transparent={isGhost} opacity={isGhost ? 0.55 : 1} /></mesh>
          <mesh position={[0, (h - 0.28) * 0.76 + 0.12, 0]}><boxGeometry args={[w - 0.34, (h - 0.28) * 0.38, 0.04]} /><meshPhysicalMaterial color="#BAE6FD" transparent opacity={isGhost ? 0.3 : 0.46} roughness={0.05} clearcoat={1} /></mesh>
          <mesh position={[(w / 2) - 0.26, h * 0.45, 0.08]}><sphereGeometry args={[0.042, 12, 12]} /><meshPhysicalMaterial color="#F2CD37" metalness={0.78} roughness={0.18} /></mesh>
        </group>
      ) : spec.kind === 'fence' ? (
        <group>
          <mesh geometry={getChamferedBrickGeo(w, 0.10, d * 0.72)} position={[0, 0, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(w, 0.10, d * 0.72)} position={[0, h - 0.10, 0]} castShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          {[-0.75, -0.25, 0.25, 0.75].map((fx, fi) => (
            <mesh key={fi} position={[fx, h / 2, 0]} castShadow={!isGhost}><cylinderGeometry args={[0.055, 0.055, h - 0.14, 12]} /><meshPhysicalMaterial {...matProps} /></mesh>
          ))}
        </group>
      ) : spec.kind === 'lamp' ? (
        <group>
          <mesh geometry={bodyGeo} castShadow={!isGhost} receiveShadow={!isGhost}>
            <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={isGhost ? 0.4 : 1.75} transparent opacity={isGhost ? 0.55 : 0.86} roughness={0.05} clearcoat={1} />
          </mesh>
          {!isGhost && <pointLight position={[0, h * 0.6, 0]} intensity={1.8} distance={7.5} color={color} />}
        </group>
      ) : spec.kind === 'xmas_tree' ? (
        <group>
          <mesh position={[0, 0.12, 0]} castShadow={!isGhost}><cylinderGeometry args={[0.16, 0.19, 0.24, 14]} /><meshPhysicalMaterial color="#582A12" roughness={0.2} clearcoat={0.8} /></mesh>
          {[
            { y: 0.36, rB: 0.46, rT: 0.22, ht: 0.34 },
            { y: 0.68, rB: 0.37, rT: 0.16, ht: 0.32 },
            { y: 0.98, rB: 0.27, rT: 0.06, ht: 0.32 }
          ].map((tr, ti) => (
            <mesh key={ti} position={[0, tr.y, 0]} castShadow={!isGhost}>
              <cylinderGeometry args={[tr.rT, tr.rB, tr.ht, 14]} />
              <meshPhysicalMaterial color={color === '#C91A09' ? '#1B5E32' : color} roughness={0.15} clearcoat={0.88} />
            </mesh>
          ))}
          <mesh position={[0, 1.24, 0]} castShadow={!isGhost}><octahedronGeometry args={[0.11, 0]} /><meshPhysicalMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={1.5} metalness={0.5} roughness={0.15} /></mesh>
          {[[0.30, 0.36, 0.16, '#E11D48'], [-0.28, 0.42, 0.18, '#FDE047'], [0.0, 0.68, 0.28, '#38BDF8'], [-0.18, 0.72, -0.18, '#E11D48']].map(([ox, oy, oz, oc], oi) => (
            <mesh key={oi} position={[ox, oy, oz]}><sphereGeometry args={[0.052, 10, 10]} /><meshPhysicalMaterial color={oc} emissive={oc} emissiveIntensity={0.8} roughness={0.1} clearcoat={1} /></mesh>
          ))}
        </group>
      ) : spec.kind === 'xmas_gift' ? (
        <group>
          <mesh geometry={getChamferedBrickGeo(w * 0.92, h * 0.85, d * 0.92)} position={[0, 0, 0]} castShadow={!isGhost} receiveShadow={!isGhost}><meshPhysicalMaterial {...matProps} /></mesh>
          <mesh geometry={getChamferedBrickGeo(w * 0.22, h * 0.88, d * 0.96)} position={[0, 0.01, 0]}><meshPhysicalMaterial color="#F2CD37" metalness={0.55} roughness={0.18} clearcoat={0.9} /></mesh>
          <mesh geometry={getChamferedBrickGeo(w * 0.96, h * 0.88, d * 0.22)} position={[0, 0.01, 0]}><meshPhysicalMaterial color="#F2CD37" metalness={0.55} roughness={0.18} clearcoat={0.9} /></mesh>
          <mesh position={[-0.10, h * 0.92, 0]} rotation={[0, 0, 0.45]}><torusGeometry args={[0.09, 0.032, 10, 16]} /><meshPhysicalMaterial color="#F2CD37" metalness={0.55} roughness={0.18} clearcoat={0.9} /></mesh>
          <mesh position={[0.10, h * 0.92, 0]} rotation={[0, 0, -0.45]}><torusGeometry args={[0.09, 0.032, 10, 16]} /><meshPhysicalMaterial color="#F2CD37" metalness={0.55} roughness={0.18} clearcoat={0.9} /></mesh>
        </group>
      ) : spec.kind === 'snowglobe' ? (
        <group>
          <mesh geometry={getRoundBrickGeo(0.46, 0.22)} position={[0, 0, 0]} castShadow={!isGhost}><meshPhysicalMaterial color="#720E0F" roughness={0.16} clearcoat={0.9} /></mesh>
          <mesh position={[0, 0.38, 0]}><coneGeometry args={[0.18, 0.34, 10]} /><meshPhysicalMaterial color="#1B5E32" roughness={0.18} clearcoat={0.85} /></mesh>
          <mesh position={[0, 0.58, 0]}><octahedronGeometry args={[0.06, 0]} /><meshPhysicalMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={1.4} /></mesh>
          <mesh position={[0, 0.46, 0]}><sphereGeometry args={[0.42, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.68]} /><meshPhysicalMaterial color="#E8F6FF" transparent opacity={isGhost ? 0.3 : 0.44} roughness={0.04} ior={1.58} clearcoat={1} depthWrite={false} /></mesh>
        </group>
      ) : (
        <mesh geometry={bodyGeo} castShadow={!isGhost} receiveShadow={!isGhost}>
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      )}

      {tubeGeo && tubeCoords.map(([tx, tz], ti) => (
        <mesh key={`tb_${ti}`} geometry={tubeGeo} position={[tx, 0.02, tz]}>
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      ))}

      {studCoords.map(([sx, sz], si) => (
        <mesh key={si} geometry={studGeo} position={[sx, h - 0.004, sz]} castShadow={!isGhost} receiveShadow={!isGhost}>
          <meshPhysicalMaterial {...matProps} />
        </mesh>
      ))}
    </group>
  );
}

export function LegoPartIconSvg({ shapeId, color = '#C91A09' }) {
  const spec = ULTRA_SHAPE_MAP[shapeId] || ULTRA_LEGO_SHAPES[0];
  const fill = color || '#C91A09';
  return (
    <svg viewBox="0 0 36 28" className="w-7 h-5 shrink-0 drop-shadow-xs">
      {spec.kind === 'xmas_tree' ? (
        <>
          <polygon points="18,3 28,14 23,14 30,23 6,23 13,14 8,14" fill="#1B5E32" stroke="#FDE047" strokeWidth="1" />
          <circle cx="18" cy="4" r="2.2" fill="#FDE047" />
        </>
      ) : spec.kind === 'xmas_gift' ? (
        <>
          <rect x="7" y="8" width="22" height="16" rx="2.5" fill={fill} stroke="#FDE047" strokeWidth="1.2" />
          <rect x="16" y="8" width="4" height="16" fill="#FDE047" />
          <rect x="7" y="14" width="22" height="4" fill="#FDE047" />
        </>
      ) : spec.kind === 'snowglobe' || spec.kind === 'dome' ? (
        <>
          <path d="M7,21 A11,11 0 0,1 29,21 Z" fill={fill} fillOpacity="0.72" stroke="rgba(255,255,255,0.65)" strokeWidth="1.2" />
          <rect x="6" y="21" width="24" height="4" rx="1.5" fill="#720E0F" />
        </>
      ) : spec.kind === 'crystal' ? (
        <polygon points="18,3 26,12 22,24 14,24 10,12" fill={fill} fillOpacity="0.75" stroke="#FFFFFF" strokeWidth="1.2" />
      ) : spec.kind === 'quarter_round' ? (
        <path d="M6,23 L30,23 A24,24 0 0,0 6,5 Z" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" />
      ) : spec.kind === 'cheese' ? (
        <polygon points="6,23 30,23 30,19 6,7" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" />
      ) : spec.kind === 'slope45' ? (
        <>
          <polygon points="4,24 32,24 14,8 4,8" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
          <rect x="6" y="4" width="6" height="4" rx="1" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="0.9" />
        </>
      ) : spec.kind === 'slope_inv' ? (
        <>
          <polygon points="4,8 32,8 32,12 14,24 4,24" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
          <rect x="7" y="4" width="6" height="4" rx="1" fill={fill} />
          <rect x="21" y="4" width="6" height="4" rx="1" fill={fill} />
        </>
      ) : spec.kind === 'curved' ? (
        <path d="M4,24 L32,24 L32,20 Q20,7 4,9 Z" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      ) : spec.kind === 'corner_slope' ? (
        <polygon points="4,24 32,24 24,10 10,8 4,14" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      ) : spec.kind === 'arch' ? (
        <path d="M3,24 L3,9 L33,9 L33,24 L26,24 L26,18 A8,8 0 0,0 10,18 L10,24 Z" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      ) : spec.kind === 'round' || spec.kind === 'cylinder2x2' || spec.kind === 'lamp' ? (
        <>
          <rect x={spec.kind === 'cylinder2x2' ? 7 : 11} y="9" width={spec.kind === 'cylinder2x2' ? 22 : 14} height="15" rx="4" fill={fill} stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
          {spec.studs && <rect x="14" y="5" width="8" height="4" rx="1.5" fill={fill} />}
        </>
      ) : spec.kind === 'cone' ? (
        <polygon points="10,24 26,24 21,9 15,9" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" />
      ) : spec.kind === 'window' || spec.kind === 'door' ? (
        <>
          <rect x="7" y="4" width="22" height="20" rx="2" fill={fill} stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" />
          <rect x="11" y="8" width="14" height={spec.kind === 'door' ? 14 : 12} fill="#8AD8F5" fillOpacity="0.65" />
          <line x1="18" y1="8" x2="18" y2="20" stroke={fill} strokeWidth="1.4" />
        </>
      ) : spec.kind === 'fence' ? (
        <>
          <rect x="4" y="9" width="28" height="3" rx="1" fill={fill} />
          <rect x="4" y="21" width="28" height="3" rx="1" fill={fill} />
          <rect x="6" y="12" width="3.5" height="9" fill={fill} />
          <rect x="14" y="12" width="3.5" height="9" fill={fill} />
          <rect x="22" y="12" width="3.5" height="9" fill={fill} />
          <rect x="28" y="12" width="3" height="9" fill={fill} />
        </>
      ) : (
        <>
          <rect x="4" y={spec.h <= 0.25 ? 16 : 10} width="28" height={spec.h <= 0.25 ? 8 : 14} rx="2.5" fill={fill} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
          {spec.studs && (
            spec.kind === 'jumper' ? (
              <rect x="14.5" y="12" width="7" height="4" rx="1.2" fill={fill} />
            ) : (
              <>
                <rect x="7" y={spec.h <= 0.25 ? 12 : 6} width="6" height="4" rx="1.2" fill={fill} />
                <rect x="23" y={spec.h <= 0.25 ? 12 : 6} width="6" height="4" rx="1.2" fill={fill} />
              </>
            )
          )}
        </>
      )}
    </svg>
  );
}

export function SafeWebGLContextGuard({ onContextStatus }) {
  const { gl } = useThree();
  useEffect(() => {
    const dom = gl?.domElement;
    if (!dom) return undefined;
    const handleLost = (e) => { e.preventDefault(); if (onContextStatus) onContextStatus('lost'); };
    const handleRestored = () => { if (onContextStatus) onContextStatus('restored'); };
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
        <button type="button" onClick={onReload} className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer">
          3D 엔진 즉시 복구
        </button>
      </div>
    </div>
  );
}

export function useSafeCanvasStatus() {
  const [ctxStatus, setCtxStatus] = useState('ok');
  const [canvasKey, setCanvasKey] = useState(0);
  const recover = () => { setCtxStatus('ok'); setCanvasKey((k) => k + 1); };
  return { ctxStatus, setCtxStatus, canvasKey, recover };
}
