// src/metaverse/Sanctuary3F.js (PART 1 — Sculpted LEGO Minifigure 35 NPCs · ABS Clearcoat PBR · 8 Zones · Quests & Builder)
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  PerspectiveCamera,
  OrbitControls,
  RoundedBox,
  ContactShadows,
  Billboard,
  Environment,
  Lightformer
} from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore } from '../store/useAppStore';
import { supabase } from '../lib/supabase';
import {
  dampAngleY,
  getAbsMicroRoughnessTexture,
  SafeWebGLContextGuard,
  WebGLRecoveryOverlay,
  useSafeCanvasStatus
} from './LegoBrickCore';
import {
  LegoGiantChristmasTree,
  LegoSnowman,
  LegoChristmasWreath,
  LegoCandyCane,
  LegoGarlandString,
  LegoGiftBoxCluster,
  LegoChristmasFireplace
} from './LegoChristmasPack';
import {
  SharedChibiAvatar,
  LegoStudGrid,
  SafeLegoGlb,
  BotanicalMultiLeafPlant
} from '../pages/VirtualChurchLobby';

const BLESSING_PASTORS = ['이성현', '방희곤', '최수경'];

const isAuthorizedPastor = (name = '', office = '') => {
  const clean = String(name).trim();
  if (BLESSING_PASTORS.some((p) => clean.includes(p))) return true;
  if (String(office).includes('목사')) return true;
  return false;
};

const DAILY_QUESTS_3F = [
  { id: 'sit_worship', title: '본당 레고 장의자에 앉아 예배드리기', reward: 15, desc: '원목 레고 장의자를 터치해 자리에 착석하세요.' },
  { id: 'watch_praise', title: '찬양팀과 함께 경배와 찬양', reward: 15, desc: '전도사님·찬양팀을 클릭해 찬양을 들으세요.' },
  { id: 'submit_offering', title: '감사/기도함에 감사제목 올리기', reward: 25, desc: '현관 우측 감사/기도함에 오늘의 감사를 남기세요.' },
  { id: 'receive_blessing', title: '목사님께 거룩한 축도 받기', reward: 20, desc: '담임목사님 또는 메뉴의 축도 버튼으로 축복을 받으세요.' },
  { id: 'place_prop', title: '레고 성전 꾸미기 소품 배치하기', reward: 20, desc: '꾸미기 모드에서 레고 소품 1개를 본당에 배치해 보세요.' }
];

const SANCTUARY_BUILD_CATALOG = [
  { id: 'plant', label: '레고 화분', cost: 5, icon: '🌿' },
  { id: 'lantern', label: '브릭 랜턴', cost: 10, icon: '🏮' },
  { id: 'flowerbed', label: '레고 꽃화단', cost: 10, icon: '💐' },
  { id: 'bench', label: '브릭 벤치', cost: 15, icon: '🪵' },
  { id: 'cafetable', label: '티타임 테이블', cost: 20, icon: '☕' },
  { id: 'goldcross', label: '황금 십자가등', cost: 25, icon: '✝️' },
  { id: 'xmas_tree', label: '크리스마스 트리', cost: 15, icon: '🎄' },
  { id: 'snowman', label: '레고 눈사람', cost: 10, icon: '⛄' },
  { id: 'xmas_gifts', label: '선물상자 세트', cost: 10, icon: '🎁' },
  { id: 'fireplace', label: '성탄 벽난로', cost: 20, icon: '🔥' }
];

const ABS_PLASTIC = {
  roughness: 0.145,
  metalness: 0.0,
  ior: 1.54,
  clearcoat: 0.90,
  clearcoatRoughness: 0.095,
  envMapIntensity: 1.15,
  get roughnessMap() { return getAbsMicroRoughnessTexture(); }
};

// =====================================================================
// 1. 싱글톤 사운드 엔진 (엘리베이터 · 축도 · 하트 · 레고 딸깍음)
// =====================================================================
let sharedAudio3F = null;
function getAudio3F() {
  if (typeof window === 'undefined') return null;
  if (!sharedAudio3F) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) sharedAudio3F = new AudioCtx();
  }
  if (sharedAudio3F && sharedAudio3F.state === 'suspended') {
    sharedAudio3F.resume().catch(() => {});
  }
  return sharedAudio3F;
}

const playLegoSnapSound = () => {
  try {
    const ctx = getAudio3F();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.055);
  } catch (_) {}
};

const playElevatorDingSound = () => {
  try {
    const ctx = getAudio3F();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 523.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);
      gain.gain.setValueAtTime(0.075, now + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.22 + 0.45);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + idx * 0.22); osc.stop(now + idx * 0.22 + 0.45);
    });
  } catch (_) {}
};

const playHolyBlessingSound = () => {
  try {
    const ctx = getAudio3F();
    if (!ctx) return;
    const now = ctx.currentTime;
    [349.23, 440.0, 523.25, 659.25, 698.46, 880.0, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.055, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 1.8);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + idx * 0.11); osc.stop(now + idx * 0.11 + 1.8);
    });
  } catch (_) {}
};

const playGraceHeartSound = () => {
  try {
    const ctx = getAudio3F();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.055, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.22);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + idx * 0.07); osc.stop(now + idx * 0.07 + 0.22);
    });
  } catch (_) {}
};

// =====================================================================
// 2. 유튜브 ID 추출 & 설교/찬양 듀얼 연동
// =====================================================================
const parseYoutubeId = (url) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|live\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : '';
};

const getSyncedSermonVideo = (storeDailyData = null) => {
  try {
    const directKeys = ['daily_worship_video_url', 'sermon_active_video_url', 'app_active_gisangogi_url', 'qt_active_video_url'];
    for (const key of directKeys) {
      const val = localStorage.getItem(key);
      if (val && parseYoutubeId(val)) {
        return { url: val, id: parseYoutubeId(val), title: localStorage.getItem('daily_worship_video_title') || '좋은나무교회 매일예배 말씀' };
      }
    }
    const sources = [];
    if (storeDailyData && typeof storeDailyData === 'object') sources.push(storeDailyData);
    ['qt_daily', 'dailyData', 'goodtree_daily_data', 'days_data'].forEach((k) => {
      const raw = localStorage.getItem(k);
      if (raw) { try { sources.push(JSON.parse(raw)); } catch (_) {} }
    });
    for (const parsed of sources) {
      const dates = Object.keys(parsed).sort().reverse();
      for (const d of dates) {
        const entry = parsed[d];
        if (!entry || typeof entry !== 'object') continue;
        const vUrl = entry.sermonVideoUrl || entry.sermonVideoId || entry.videoUrl || entry.videoId || entry.youtubeUrl || entry.qtVideoUrl || entry.url;
        if (vUrl && parseYoutubeId(String(vUrl))) {
          return { url: String(vUrl), id: parseYoutubeId(String(vUrl)), title: entry.sermonTitle || entry.qtTitle || entry.title || `${d} 매일예배 말씀` };
        }
      }
    }
  } catch (_) {}
  return { url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk', id: 'jfKfPfyJRdk', title: '기적이 상식이 되는 5일의 기도 (매일예배)' };
};

const getSyncedPraiseVideo = (storeDailyData = null) => {
  try {
    const praiseUrl = localStorage.getItem('praise_active_video_url');
    if (praiseUrl && parseYoutubeId(praiseUrl)) {
      return { url: praiseUrl, id: parseYoutubeId(praiseUrl), title: localStorage.getItem('praise_active_video_title') || '좋은나무 찬양단 (전도사님 인도) 경배와 찬양' };
    }
    const synced = getSyncedSermonVideo(storeDailyData);
    if (synced && synced.id) return { ...synced, title: '좋은나무 찬양단 (전도사님 인도) 경배와 찬양' };
  } catch (_) {}
  return { url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk', id: 'jfKfPfyJRdk', title: '좋은나무 찬양단 (전도사님 인도) 경배와 찬양' };
};

// =====================================================================
// 3. 고해상도 512px LEGO ABS 텍스처 생성기 (anisotropy = 8)
// =====================================================================
function makeCanvasTexture(drawFn, width = 512, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeLegoWoodBrickTexture(baseHex = '#B86B2E', lineHex = '#7C4218') {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = r % 2 === 0 ? baseHex : '#AA5F26';
      ctx.fillRect(0, y + 3, w, rh - 5);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, y + 3, w, 3);
      ctx.fillStyle = lineHex; ctx.fillRect(0, y, w, 3);
      const off = (r % 2) * (w / 4);
      for (let x = off; x < w; x += w / 2) ctx.fillRect(x, y, 3, rh);
    }
  }, 512, 512);
}

function makeLegoSanctuaryTileTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#1E293B'; ctx.fillRect(0, 0, w, h);
    const step = w / 8;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#3B4554' : '#333D4B';
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, 3);
      }
    }
  }, 512, 512);
}

function makeLegoWallBrickTexture(baseHex = '#F3E5AB', seamHex = '#D4C386') {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = seamHex; ctx.lineWidth = 3;
    const rows = 8, cols = 4, rh = h / rows, cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      const offset = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + rh); ctx.stroke();
      }
    }
  }, 512, 512);
}

function makeVerticalSlatDoorTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#C6823F'; ctx.fillRect(0, 0, w, h);
    const slatCount = 16, slatW = w / slatCount;
    for (let i = 0; i < slatCount; i++) {
      const x = i * slatW;
      ctx.fillStyle = i % 2 === 0 ? '#D4924F' : '#B87434';
      ctx.fillRect(x, 0, slatW - 2, h);
      ctx.fillStyle = '#5C3418'; ctx.fillRect(x + slatW - 2, 0, 2, h);
    }
  }, 256, 512);
}

function makeBrushedSteelTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#CBD5E1'); grad.addColorStop(0.4, '#F8FAFC'); grad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  }, 256, 256);
}

function makeHallwayMarbleTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#D9C79E'; ctx.fillRect(0, 0, w, h);
    const step = w / 4;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#F4E5C2' : '#EFE0B8';
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
      }
    }
  }, 512, 512);
}

function makeCrystalClearGlassTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(138, 216, 245, 0.45)');
    grad.addColorStop(0.5, 'rgba(240, 249, 255, 0.20)');
    grad.addColorStop(1, 'rgba(138, 216, 245, 0.48)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  }, 512, 128);
}

function makeRoomSignTexture(title, subTitle, badgeColor = '#10B981') {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath(); ctx.roundRect(12, 12, w - 24, h - 24, 34); ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = badgeColor; ctx.stroke();
    ctx.fillStyle = badgeColor; ctx.font = '900 23px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(subTitle, w / 2, 54);
    ctx.fillStyle = '#0F172A'; ctx.font = '900 44px sans-serif';
    ctx.fillText(title, w / 2, 124);
  }, 420, 175);
}

// =====================================================================
// 4. 통로 & 장의자 물리 충돌(AABB) & 스마트 길찾기
// =====================================================================
const PEW_ROWS = [-2.2, -0.8, 0.6, 2.0, 3.4, 4.8];
const PEW_COLS = [
  { colId: 'L', x: -4.85, width: 2.85, name: '좌측 장로·성도석' },
  { colId: 'C', x: 0.0, width: 3.55, name: '중앙 성도석' },
  { colId: 'R', x: 4.85, width: 2.85, name: '우측 성도석' }
];
const AISLE_X_LEFT = -2.65;
const AISLE_X_RIGHT = 2.65;

const OBSTACLE_BOXES = [
  { minX: -9.0, maxX: 9.0, minZ: -8.5, maxZ: -2.95 },
  { minX: 3.15, maxX: 7.2, minZ: -3.05, maxZ: -1.85 },
  { minX: -9.0, maxX: -1.45, minZ: 7.25, maxZ: 7.75 },
  { minX: 1.45, maxX: 9.0, minZ: 7.25, maxZ: 7.75 },
  ...PEW_ROWS.flatMap((rz) =>
    PEW_COLS.map((col) => ({
      minX: col.x - col.width / 2 - 0.14, maxX: col.x + col.width / 2 + 0.14,
      minZ: rz - 0.34, maxZ: rz + 0.36
    }))
  )
];

function isPointBlocked3F(x, z) {
  if (x < -7.2 || x > 7.2 || z < -2.9 || z > 10.4) return true;
  for (const box of OBSTACLE_BOXES) {
    if (x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ) return true;
  }
  return false;
}

function resolveCollision3F(nx, nz, radius = 0.24) {
  let x = Math.max(-7.1, Math.min(7.1, nx));
  let z = Math.max(-2.85, Math.min(10.3, nz));
  for (const box of OBSTACLE_BOXES) {
    const closestX = Math.max(box.minX, Math.min(x, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
    const dx = x - closestX, dz = z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      x += (dx / dist) * (radius - dist);
      z += (dz / dist) * (radius - dist);
    }
  }
  return [x, z];
}

function computeSmartPath3F(sx, sz, rawEx, rawEz) {
  const [ex, ez] = resolveCollision3F(rawEx, rawEz);
  if ((sz <= 7.4 && ez > 7.4) || (sz > 7.4 && ez <= 7.4)) {
    const preDoorZ = sz <= 7.4 ? 6.55 : 8.35;
    const postDoorZ = sz <= 7.4 ? 8.35 : 6.55;
    return [[0.0, preDoorZ], [0.0, postDoorZ], [ex, ez]];
  }
  let directClear = true;
  for (let i = 1; i <= 14; i++) {
    if (isPointBlocked3F(sx + ((ex - sx) * i) / 14, sz + ((ez - sz) * i) / 14)) { directClear = false; break; }
  }
  if (directClear) return [[ex, ez]];
  const bestAisleX =
    Math.abs(sx - AISLE_X_LEFT) + Math.abs(ex - AISLE_X_LEFT) <= Math.abs(sx - AISLE_X_RIGHT) + Math.abs(ex - AISLE_X_RIGHT)
      ? AISLE_X_LEFT : AISLE_X_RIGHT;
  return [[bestAisleX, sz], [bestAisleX, ez], [ex, ez]];
}

// =====================================================================
// 5. 3층 8대 인터랙션 존 & 성별 분리 헤어 35명 레고 미니피규어 NPC
// =====================================================================
const ZONES_3F = [
  { id: 'zone_3f_offering', code: '01', subCode: '감사/기도함', name: '감사/기도함', pos: [4.25, 0, 6.25], isOfferingBox: true, badge: '01 레고 감사/기도함', title: '좋은나무교회 감사/기도함', desc: '본당 십자가 현관문 오른편 벽면에 비치된 레고 원목 감사/기도함입니다.' },
  { id: 'zone_3f_praise_team', code: '02', subCode: '찬양·악기팀', name: '찬양팀', pos: [-0.2, 0, -2.85], isPraiseZone: true, badge: '02 레고 찬양·악기팀', title: '찬양인도자 & 싱어·듀얼 신디사이저·그랜드피아노·드럼', desc: '레고 미니피겨 찬양팀이 함께 경배와 찬양을 올려드립니다.' },
  { id: 'zone_3f_pastor_pulpit', code: '03', subCode: '강대상·목사님', name: '중앙 강대상', pos: [1.2, 0, -2.85], isSermonZone: true, badge: '03 강대상·목사님', title: '3층 대예배당 레고 강대상 & 주일 설교 스크린', desc: '강대상 뒤편에서 담임목사님이 말씀을 선포하시고 거룩한 축도를 베푸십니다.' },
  { id: 'zone_3f_rep_prayer', code: '04', subCode: '대표기도석', name: '대표기도석', pos: [-3.8, 0, -2.85], badge: '04 대표기도석(좌측)', title: '강단 좌측 대표기도 전용 미니 강대상', desc: '강단 왼편 위쪽에 2단 발판과 함께 자리한 대표기도 전용 미니 강대상입니다.' },
  { id: 'zone_3f_welcome_pew', code: '05', subCode: '환영석', name: '새가족 환영석', pos: [-1.8, 0, 0.5], seatTarget: { x: 0.35, z: 0.52, rowLabel: '중앙 새가족 환영석 (3열)' }, isSeatZone: true, badge: '05 새가족 환영석', title: '"좋은나무교회 환영합니다" 새가족 지정석', desc: '레고 장의자 방석에 앉으시면 정자세로 착석합니다.' },
  { id: 'zone_3f_broadcast_terrace', code: '06', subCode: '방송실·테라스', name: '방송실', pos: [-6.2, 0, 3.6], badge: '06 테라스 방송실', title: '4층 연결 측면 테라스 끝 & 예배 방송실', desc: '트리플 모니터 3대와 오디오 믹서로 예배 실황을 송출합니다.' },
  { id: 'zone_3f_cross_door', code: '07', subCode: '십자가현관문', name: '십자가 현관문', pos: [0.0, 0, 6.55], isCrossDoor: true, badge: '07 스틸십자가 현관문', title: '본당 시그니처 — 은색 스틸 십자가 현관문', desc: '다가가거나 클릭하면 문이 열리며 외부 복도와 엘리베이터 홀이 나타납니다.' },
  { id: 'zone_3f_hall_elevator', code: '08', subCode: '3F엘리베이터', name: '3F 엘리베이터', pos: [0.0, 0, 9.25], isElevator: true, badge: '08 3F 복도·엘리베이터', title: '3층 본당 외부 복도 & 자동 개폐 엘리베이터', desc: '다가가면 차임벨과 함께 문이 열리며 1F~7F으로 이동합니다.' }
];

const PASTOR_NPC = {
  id: 'pastor_main', name: '이성현 담임목사님', role: '좋은나무교회 담임목사 · 설교 및 축도', canBless: true,
  x: -0.2, y: 0.86, z: -5.72, rotY: 0, gender: 'male', hairStyle: 'm_classic', shirt: '#1E293B', pants: '#0F172A', hair: '#18181B',
  dialogues: [
    '할렐루야! 레고 모듈러로 새로 단장한 좋은나무교회 대예배당에 오신 성도님들을 축복합니다',
    '정면 건너편 4층 투명 통유리 앞 중앙 TV로 찬양 가사와 말씀 요약이 선명하게 잘 보이네요!',
    '저를 클릭하셔서 [거룩한 축도 받기]를 누르시면 하늘에서 홀리라이트 축복이 내려옵니다'
  ]
};

const REP_PRAYER_NPC = {
  id: 'rep_prayer_elder', name: '최장로 (대표기도)', role: '주일예배 대표기도 위원',
  x: -4.65, y: 0.82, z: -4.88, rotY: 0.12, gender: 'male', hairStyle: 'm_slick', shirt: '#1E3A8A', pants: '#0F172A', hair: '#64748B',
  dialogues: ['거룩하신 하나님 아버지, 강단 왼편 미니 강대상에서 온 성도를 대표하여 간절히 기도드립니다', '담임목사님께 성령의 갑절의 능력을 부어주시고 선포되는 말씀마다 생명이 넘치게 하옵소서!']
};

const BROADCAST_ENGINEER_NPC = {
  id: 'broadcast_engineer', name: '박간사 (방송실 컨트롤)', role: '예배 미디어·음향 엔지니어',
  x: -7.50, y: 2.96, z: 4.15, rotY: Math.PI / 2, gender: 'male', hairStyle: 'm_crop', shirt: '#0284C7', pants: '#1E293B', hair: '#18181B',
  dialogues: ['좌측 테라스 끝 레고 방송실 콘솔에서 트리플 모니터 3대와 믹서 완벽 세팅했습니다', '따뜻한 본당 조명과 4층 통유리가 어우러져 예배 실황 화면이 아주 선명하게 잘 나오네요!']
};

const PRAISE_TEAM_5_NPCS = [
  { id: 'praise_leader', name: '전도사님 (찬양인도·통기타)', role: '좋은나무 찬양단 인도자', isLeader: true, hasAcousticGuitar: true, x: -0.95, y: 0.48, z: -3.75, rotY: 0, gender: 'male', hairStyle: 'm_natural', isSkirt: false, shirt: '#2563EB', pants: '#1E293B', hair: '#18181B', dialogues: ['다 함께 두 손을 높이 들고 전심으로 주님을 찬양합시다!', '저를 클릭하시면 매일예배 찬양 유튜브 영상이 바로 재생됩니다!'] },
  { id: 'singer_m1', name: '이형제 (싱어)', role: '찬양단 테너 싱어', x: -2.55, y: 0.48, z: -3.88, rotY: 0.14, gender: 'male', hairStyle: 'm_crop', isSkirt: false, shirt: '#38BDF8', pants: '#0F172A', hair: '#18181B', dialogues: ['주님 다시 오실 날을 소망하며 전심으로 찬양합니다'] },
  { id: 'singer_f1', name: '박자매 (싱어)', role: '찬양단 알토 싱어', x: -1.75, y: 0.48, z: -3.85, rotY: 0.08, gender: 'female', hairStyle: 'f_long', isSkirt: true, shirt: '#F472B6', pants: '#FBCFE8', hair: '#5C3A21', dialogues: ['주님 한 분만으로 나는 만족해~ 기쁨으로 찬양해요'] },
  { id: 'singer_f2', name: '최자매 (싱어)', role: '찬양단 소프라노 싱어', x: 0.65, y: 0.48, z: -3.85, rotY: -0.08, gender: 'female', hairStyle: 'f_ponytail', isSkirt: true, shirt: '#FACC15', pants: '#FEF08A', hair: '#78350F', dialogues: ['소프라노 파트로 하나님의 아름다우심을 노래합니다'] },
  { id: 'singer_m2', name: '정형제 (싱어)', role: '찬양단 베이스 싱어', x: 1.55, y: 0.48, z: -3.88, rotY: -0.14, gender: 'male', hairStyle: 'm_classic', isSkirt: false, shirt: '#10B981', pants: '#1E293B', hair: '#451A03', dialogues: ['드럼과 건반 반주에 맞춰 온 맘 다해 주님을 찬양합니다'] }
];

const BAND_INSTRUMENT_NPCS = [
  { id: 'sanctuary_pianist', name: '이자매 (듀얼 키보드·신디사이저)', role: '예배 메인 건반 반주자', x: 4.15, y: 0.0, z: -2.42, rotY: Math.PI, isPianist: true, gender: 'female', hairStyle: 'f_long', isSkirt: true, shirt: '#A855F7', pants: '#F3E8FF', hair: '#451A03', dialogues: ['우측 회중석 맨 앞 듀얼 신디사이저 자리에서 연주합니다'] },
  { id: 'sanctuary_drummer', name: '최형제 (ATV 드럼)', role: '찬양단 메인 드러머', x: 5.38, y: 0.48, z: -6.08, rotY: -0.22, isDrummer: true, gender: 'male', hairStyle: 'm_crop', isSkirt: false, shirt: '#EF4444', pants: '#1E293B', hair: '#18181B', dialogues: ['강단 우측 레고 드럼 매트 위에서 찬양의 리듬을 이끕니다'] }
];

const CONGREGATION_NPCS = [
  { id: 'elder_1', name: '김장로 (시무장로)', role: '예배위원회 시무장로', x: -5.45, z: -2.28, seated: true, gender: 'male', hairStyle: 'm_slick', shirt: '#1E293B', pants: '#0F172A', hair: '#94A3B8', dialogues: ['아멘! 바로 앞 왼편 발판 위 대표기도석에서 올려드린 기도에 큰 은혜를 받습니다'] },
  { id: 'elder_2', name: '이장로 (수석장로)', role: '당회 서기·수석장로', x: -4.15, z: -2.28, seated: true, gender: 'male', hairStyle: 'm_classic', shirt: '#334155', pants: '#0F172A', hair: '#E2E8F0', dialogues: ['레고 브릭으로 꾸며진 좋은나무교회 본당이 더욱 경건하고 아늑하군요'] },
  { id: 'elder_3', name: '박장로 (예배위원장)', role: '예배위원장 장로', x: -5.45, z: -0.88, seated: true, gender: 'male', hairStyle: 'm_crop', shirt: '#1E3A8A', pants: '#0F172A', hair: '#CBD5E1', dialogues: ['은색 철제 십자가 현관문을 열고 들어올 때마다 마음이 경건해집니다'] },
  { id: 'elder_4', name: '정장로 (선교위원장)', role: '국내외 선교위원장', x: -4.15, z: -0.88, seated: true, gender: 'male', hairStyle: 'm_slick', shirt: '#27272A', pants: '#18181B', hair: '#9CA3AF', dialogues: ['아멘! 할렐루야~ 선포되는 말씀마다 생명의 역사가 일어납니다!'] },
  { id: 'left_f1', name: '최권사', role: '마리아 여전도회 권사', x: -5.45, z: 0.52, seated: true, gender: 'female', hairStyle: 'f_bun', isSkirt: true, shirt: '#EC4899', pants: '#FBCFE8', hair: '#451A03', dialogues: ['주님, 우리 자녀들과 다음세대에 믿음의 복을 내려주옵소서'] },
  { id: 'left_m1', name: '강집사 (남성도)', role: '남선교회 총무집사', x: -4.15, z: 0.52, seated: true, gender: 'male', hairStyle: 'm_classic', shirt: '#0284C7', pants: '#1E293B', hair: '#1C1917', dialogues: ['왼쪽 위 4층 테라스 끝 방송실 장비들이 정말 멋지게 갖춰져 있네요'] },
  { id: 'left_f2', name: '윤권사', role: '권사회 부회장', x: -5.35, z: 1.92, seated: true, gender: 'female', hairStyle: 'f_bob', isSkirt: true, shirt: '#0D9488', pants: '#CCFBF1', hair: '#18181B', dialogues: ['성경책을 펴고 오늘 주실 말씀의 은혜를 사모합니다'] },
  { id: 'left_m2', name: '장집사', role: '안수집사회 회원', x: -4.20, z: 3.32, seated: true, gender: 'male', hairStyle: 'm_natural', shirt: '#4F46E5', pants: '#1E293B', hair: '#27272A', dialogues: ['할렐루야! 주일마다 성도님들과 함께 예배드림이 가장 큰 기쁨입니다.'] },
  { id: 'center_f1', name: '한권사 (여전도회)', role: '루디아 여전도회 회장', x: -1.05, z: -2.28, seated: true, gender: 'female', hairStyle: 'f_bun', isSkirt: true, shirt: '#A855F7', pants: '#E9D5FF', hair: '#5C3A21', dialogues: ['아멘! 강대상 바로 앞 중앙 1열에서 말씀을 들으니 은혜가 배가 되네요'] },
  { id: 'center_m1', name: '윤안수집사 (남선교회)', role: '안수집사회 부회장', x: 0.85, z: -2.28, seated: true, gender: 'male', hairStyle: 'm_crop', shirt: '#0D9488', pants: '#1E293B', hair: '#27272A', dialogues: ['할렐루야! 온 가족이 함께 본당에서 예배드리니 참 기쁩니다.'] },
  { id: 'center_f2', name: '서자매 (청년부)', role: '여호수아 청년부 리더', x: -0.95, z: -0.88, seated: true, gender: 'female', hairStyle: 'f_long', isSkirt: true, shirt: '#F43F5E', pants: '#FECDD3', hair: '#78350F', dialogues: ['찬양 인도 따라 부르는데 마음이 뜨거워져요'] },
  { id: 'center_m2', name: '조형제 (청년부)', role: '청년부 새가족팀', x: 0.95, z: -0.88, seated: true, gender: 'male', hairStyle: 'm_natural', shirt: '#22C55E', pants: '#1E293B', hair: '#18181B', dialogues: ['찬양팀과 목사님 말씀에 청년부 모두가 큰 힘을 얻습니다!'] },
  { id: 'center_f3', name: '김집사 (새가족환영)', role: '새가족부 섬김이', x: -1.15, z: 0.52, seated: true, gender: 'female', hairStyle: 'f_bob', isSkirt: true, shirt: '#F59E0B', pants: '#FDE68A', hair: '#5C3A21', dialogues: ['새가족 환영석 바로 옆자리라 새가족분들과 반갑게 인사 나눴어요'] },
  { id: 'center_f4', name: '임집사 (여성도)', role: '3교구 구역장', x: -0.95, z: 1.92, seated: true, gender: 'female', hairStyle: 'f_ponytail', isSkirt: true, shirt: '#EC4899', pants: '#FCE7F3', hair: '#451A03', dialogues: ['오른편 뒤쪽 벽 감사/기도함에 넣은 가정의 기도제목이 꼭 응답되길 소망합니다'] },
  { id: 'center_m3', name: '송성도 (남성도)', role: '좋은나무 성도', x: 0.95, z: 1.92, seated: true, gender: 'male', hairStyle: 'm_crop', shirt: '#3B82F6', pants: '#1E293B', hair: '#27272A', dialogues: ['아멘! 한 주간 세상에서 지친 마음이 말씀으로 새 힘을 얻습니다'] },
  { id: 'center_m4', name: '백집사', role: '찬양대원', x: -0.85, z: 3.32, seated: true, gender: 'male', hairStyle: 'm_classic', shirt: '#0284C7', pants: '#1E293B', hair: '#18181B', dialogues: ['4층 통유리가 투명한 크리스탈 글라스라 위층 자모실까지 훤히 다 보이네요!'] },
  { id: 'center_f5', name: '노권사', role: '중보기도팀', x: 0.90, z: 4.72, seated: true, gender: 'female', hairStyle: 'f_bun', isSkirt: true, shirt: '#8B5CF6', pants: '#EDE9FE', hair: '#451A03', dialogues: ['뒤쪽 자리에서도 목사님 말씀이 귀에 쏙쏙 들어옵니다'] },
  { id: 'right_f1', name: '오권사', role: '중보기도팀 권사', x: 4.05, z: -0.88, seated: true, gender: 'female', hairStyle: 'f_bob', isSkirt: true, shirt: '#14B8A6', pants: '#CCFBF1', hair: '#451A03', dialogues: ['오른쪽 앞자리는 듀얼 신디사이저 반주자랑 드럼 연주가 한눈에 보여요'] },
  { id: 'right_m1', name: '신집사 (남성도)', role: '찬양위원회 집사', x: 5.35, z: -0.88, seated: true, gender: 'male', hairStyle: 'm_classic', shirt: '#6366F1', pants: '#1E293B', hair: '#18181B', dialogues: ['따뜻한 벽면 랜턴과 트러스 조명이 은은하게 퍼지니 성전이 더욱 거룩합니다'] },
  { id: 'right_f2', name: '유자매 (여성도)', role: '주일학교 교사', x: 4.15, z: 0.52, seated: true, gender: 'female', hairStyle: 'f_long', isSkirt: true, shirt: '#EC4899', pants: '#FCE7F3', hair: '#5C3A21', dialogues: ['아멘! 목사님 말씀 한 구절 한 구절이 제게 주시는 음성 같습니다.'] },
  { id: 'right_m2', name: '황성도 (남성도)', role: '새가족부 성도', x: 5.35, z: 1.92, seated: true, gender: 'male', hairStyle: 'm_crop', shirt: '#EAB308', pants: '#1E293B', hair: '#451A03', dialogues: ['할렐루야! 우리 좋은나무교회 공동체가 날마다 부흥하길 기도합니다.'] },
  { id: 'right_f3', name: '배집사 (여성도)', role: '친교봉사팀 집사', x: 4.05, z: 3.32, seated: true, gender: 'female', hairStyle: 'f_ponytail', isSkirt: true, shirt: '#8B5CF6', pants: '#EDE9FE', hair: '#27272A', dialogues: ['예배 끝나고 2층 북카페에서 성도님들과 시원한 아메리카노 마시며 교제해요'] },
  { id: 'pastor_choi_3f', name: '최수경 목사님 (축도·중보)', role: '좋은나무교회 목사 · 예배 및 축도 사역', canBless: true, x: AISLE_X_RIGHT, z: 5.85, rotY: Math.PI, seated: false, gender: 'female', hairStyle: 'f_bob', isSkirt: true, autoWave: true, shirt: '#4F46E5', pants: '#E0E7FF', hair: '#3F2305', dialogues: ['사랑하는 성도님! 3층 레고 대예배당에 오신 것을 주님의 이름으로 축복합니다'] },
  { id: 'usher_door_left', name: '홍권사 (현관 안내위원)', role: '본당 십자가 현관문 안내팀장', x: -1.75, z: 6.55, rotY: Math.PI, seated: false, gender: 'female', hairStyle: 'f_bun', isSkirt: true, autoWave: true, shirt: '#E11D48', pants: '#FFE4E6', hair: '#451A03', dialogues: ['할렐루야! 은색 스틸 십자가 현관문을 열고 들어오시는 성도님들 환영합니다'] },
  { id: 'usher_door_right', name: '구집사 (현관 안내위원)', role: '본당 예배 안내위원', x: 1.75, z: 6.55, rotY: Math.PI, seated: false, gender: 'male', hairStyle: 'm_classic', autoWave: true, shirt: '#1E3A8A', pants: '#0F172A', hair: '#18181B', dialogues: ['현관문 너머 복도 중앙에 전 층(1F~7F)으로 이동하는 스테인리스 엘리베이터가 있습니다!'] }
];

// =====================================================================
// 6. 퀘스트(!) 마커 · 레고 성전 꾸미기 소품 6종 · 통기타 소품 · 홀리라이트
// =====================================================================
function QuestExclamationMarker({ position, completed = false }) {
  const ref = useRef();
  const tex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = completed ? '#10B981' : '#F59E0B';
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 54, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 72px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(completed ? '✓' : '!', w / 2, h / 2 + 4);
  }, 128, 128), [completed]);

  useEffect(() => () => tex.dispose(), [tex]);
  useFrame(({ clock }) => { if (ref.current) ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 4.2) * 0.10; });

  return (
    <group ref={ref} position={position}>
      <Billboard><mesh renderOrder={22}><planeGeometry args={[0.42, 0.42]} /><meshBasicMaterial map={tex} transparent depthTest={false} /></mesh></Billboard>
    </group>
  );
}

function SanctuaryPlacedProp3D({ prop, isBuilderMode, onRemove }) {
  return (
    <group position={[prop.x, 0, prop.z]} onClick={(e) => { if (!isBuilderMode) return; e.stopPropagation(); if (onRemove) onRemove(prop); }}>
      {prop.type === 'plant' && <BotanicalMultiLeafPlant position={[0, 0, 0]} variant="ficus_tree" scale={0.95} />}
      {prop.type === 'lantern' && (
        <SafeLegoGlb
          url="/models/lego_lamp.glb"
          scale={0.75}
          fallback={
            <group>
              <RoundedBox args={[0.32, 0.10, 0.32]} position={[0, 0.05, 0]} radius={0.015}><meshPhysicalMaterial color="#27272A" {...ABS_PLASTIC} /></RoundedBox>
              <mesh position={[0, 0.56, 0]}><cylinderGeometry args={[0.05, 0.05, 0.96, 8]} /><meshPhysicalMaterial color="#78350F" {...ABS_PLASTIC} /></mesh>
              <RoundedBox args={[0.28, 0.32, 0.28]} position={[0, 1.16, 0]} radius={0.02}><meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={1.4} /></RoundedBox>
            </group>
          }
        />
      )}
      {prop.type === 'flowerbed' && <SafeLegoGlb url="/models/lego_flower_planter.glb" scale={0.85} />}
      {prop.type === 'bench' && (
        <group>
          <RoundedBox args={[1.30, 0.09, 0.46]} position={[0, 0.36, 0.02]} radius={0.03} castShadow><meshPhysicalMaterial color="#C67B42" {...ABS_PLASTIC} /></RoundedBox>
          <RoundedBox args={[1.30, 0.36, 0.08]} position={[0, 0.58, -0.19]} rotation={[-0.14, 0, 0]} radius={0.03} castShadow><meshPhysicalMaterial color="#8B4A21" {...ABS_PLASTIC} /></RoundedBox>
          {[-0.56, 0.56].map((lx, i) => (<RoundedBox key={i} args={[0.09, 0.48, 0.44]} position={[lx, 0.24, 0]} radius={0.025} castShadow><meshPhysicalMaterial color="#18181B" {...ABS_PLASTIC} /></RoundedBox>))}
        </group>
      )}
      {prop.type === 'cafetable' && (
        <group>
          <mesh position={[0, 0.64, 0]} castShadow><cylinderGeometry args={[0.42, 0.42, 0.06, 20]} /><meshPhysicalMaterial color="#F8FAFC" {...ABS_PLASTIC} /></mesh>
          <mesh position={[0, 0.32, 0]}><cylinderGeometry args={[0.055, 0.065, 0.60, 12]} /><meshPhysicalMaterial color="#334155" metalness={0.6} roughness={0.2} /></mesh>
          <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.24, 0.26, 0.05, 16]} /><meshPhysicalMaterial color="#1E293B" {...ABS_PLASTIC} /></mesh>
        </group>
      )}
      {prop.type === 'goldcross' && <SafeLegoGlb url="/models/lego_cross_stand.glb" scale={0.82} />}
      {prop.type === 'xmas_tree' && <LegoGiantChristmasTree position={[0, 0, 0]} scale={0.58} showGifts={true} />}
      {prop.type === 'snowman' && <LegoSnowman position={[0, 0, 0]} scale={0.78} />}
      {prop.type === 'xmas_gifts' && <LegoGiftBoxCluster position={[0, 0, 0]} scale={0.92} />}
      {prop.type === 'fireplace' && <LegoChristmasFireplace position={[0, 0, 0]} scale={0.78} />}
    </group>
  );
}

function LegoAcousticGuitarAccessory({ position = [0.04, 0.50, 0.18], rotation = [0.08, 0.12, -0.42] }) {
  return (
    <group position={position} rotation={rotation}>
      {/* 현대적 드레드넛(Figure-8) 바디: 하단 바우트 + 상단 바우트 곡면 */}
      <mesh position={[-0.08, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.135, 0.135, 0.068, 18]} />
        <meshStandardMaterial color="#D9822B" roughness={0.28} metalness={0.06} />
      </mesh>
      <mesh position={[0.06, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.105, 0.105, 0.066, 18]} />
        <meshStandardMaterial color="#E08E36" roughness={0.28} metalness={0.06} />
      </mesh>
      {/* 허리(Waist) 연결부 & 바인딩 */}
      <mesh position={[-0.01, 0, 0]} castShadow>
        <boxGeometry args={[0.12, 0.155, 0.064]} />
        <meshStandardMaterial color="#D9822B" roughness={0.3} />
      </mesh>
      {/* 사운드홀 & 골드 로제트 링 */}
      <mesh position={[0.035, 0, 0.035]}>
        <circleGeometry args={[0.042, 16]} />
        <meshBasicMaterial color="#18181B" />
      </mesh>
      <mesh position={[0.035, 0, 0.036]}>
        <ringGeometry args={[0.042, 0.052, 18]} />
        <meshBasicMaterial color="#FEF3C7" />
      </mesh>
      {/* 티어드롭 픽가드 & 브릿지 */}
      <mesh position={[0.005, -0.055, 0.036]} rotation={[0, 0, 0.25]}>
        <circleGeometry args={[0.036, 12]} />
        <meshStandardMaterial color="#451A03" roughness={0.25} />
      </mesh>
      <mesh position={[-0.085, 0, 0.038]}>
        <boxGeometry args={[0.028, 0.095, 0.014]} />
        <meshStandardMaterial color="#291709" roughness={0.4} />
      </mesh>
      {/* 지판(Fretboard) + 넥 */}
      <mesh position={[0.28, 0, 0.015]} castShadow>
        <boxGeometry args={[0.36, 0.038, 0.022]} />
        <meshStandardMaterial color="#3B2314" roughness={0.45} />
      </mesh>
      {/* 은색 프렛 줄 4개 */}
      {[0.17, 0.23, 0.29, 0.35].map((fx, fi) => (
        <mesh key={fi} position={[fx, 0, 0.027]}>
          <boxGeometry args={[0.004, 0.036, 0.003]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.8} roughness={0.2} />
        </mesh>
      ))}
      {/* 헤드스톡 & 튜닝 페그 */}
      <mesh position={[0.49, 0, 0.01]} rotation={[0, -0.14, 0]} castShadow>
        <boxGeometry args={[0.095, 0.055, 0.020]} />
        <meshStandardMaterial color="#291709" roughness={0.35} />
      </mesh>
      {[-0.032, 0.032].map((py, pi) => (
        <mesh key={pi} position={[0.49, py, 0.01]}>
          <boxGeometry args={[0.06, 0.012, 0.012]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.18} />
        </mesh>
      ))}
      {/* 어깨 스트랩 */}
      <mesh position={[-0.05, 0.14, -0.04]} rotation={[0, 0, -0.65]}>
        <boxGeometry args={[0.36, 0.026, 0.012]} />
        <meshStandardMaterial color="#18181B" roughness={0.7} />
      </mesh>
    </group>
  );
}

function HolyLightBeamEffect3F({ targetPos, pastorName, targetName }) {
  const beamRef = useRef(), ring1Ref = useRef(), ring2Ref = useRef(), particlesRef = useRef();
  const blessingBannerTex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(120, 53, 15, 0.92)'); grad.addColorStop(0.5, 'rgba(217, 119, 6, 0.96)'); grad.addColorStop(1, 'rgba(120, 53, 15, 0.92)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(10, 10, w - 20, h - 20, 32); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#FEF08A'; ctx.stroke();
    ctx.fillStyle = '#FEF08A'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${pastorName || '목사님'}의 축도 (HOLY BENEDICTION)`, w / 2, 46);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 28px serif';
    ctx.fillText(`${targetName} 성도님에게 하나님의 은혜와 평강이`, w / 2, 88);
    ctx.fillText(`영원토록 함께 있을지어다! 아멘`, w / 2, 126);
  }, 600, 150), [pastorName, targetName]);

  useEffect(() => () => blessingBannerTex.dispose(), [blessingBannerTex]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (beamRef.current) { const p = 1 + Math.sin(t * 5) * 0.08; beamRef.current.scale.set(p, 1, p); }
    if (ring1Ref.current) ring1Ref.current.rotation.z = t * 1.8;
    if (ring2Ref.current) { ring2Ref.current.rotation.z = -t * 2.2; ring2Ref.current.position.y = 0.6 + ((t * 0.8) % 2.4); }
    if (particlesRef.current) { particlesRef.current.rotation.y = t * 1.2; particlesRef.current.position.y = (t * 0.9) % 2.2; }
  });

  if (!targetPos) return null;
  return (
    <group position={[targetPos[0], 0.02, targetPos[2]]}>
      <mesh ref={beamRef} position={[0, 3.2, 0]}><cylinderGeometry args={[0.95, 0.68, 6.4, 20, 1, true]} /><meshBasicMaterial color="#FDE047" transparent opacity={0.38} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <mesh ref={ring1Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[0.52, 0.76, 24]} /><meshBasicMaterial color="#FACC15" side={THREE.DoubleSide} transparent opacity={0.9} /></mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.0, 0]}><ringGeometry args={[0.45, 0.54, 20]} /><meshBasicMaterial color="#FFFFFF" side={THREE.DoubleSide} transparent opacity={0.85} /></mesh>
      <group ref={particlesRef}>
        {Array.from({ length: 10 }).map((_, i) => {
          const ang = (i / 10) * Math.PI * 2;
          return <mesh key={i} position={[Math.cos(ang) * 0.42, (i / 10) * 2.2, Math.sin(ang) * 0.42]}><boxGeometry args={[0.07, 0.07, 0.07]} /><meshBasicMaterial color={i % 2 === 0 ? '#FFFFFF' : '#FDE047'} /></mesh>;
        })}
      </group>
      <pointLight position={[0, 2.6, 0]} intensity={5.0} distance={6.5} color="#FDE047" />
      <Billboard position={[0, 2.35, 0]}><mesh renderOrder={30}><planeGeometry args={[2.5, 0.64]} /><meshBasicMaterial map={blessingBannerTex} transparent depthTest={false} /></mesh></Billboard>
    </group>
  );
}

function SmartCutawayWall({ wallSide, minOpacity = 0.06, children }) {
  const groupRef = useRef();
  useFrame(({ camera }) => {
    if (!groupRef.current) return;
    let shouldFade = false;
    if (wallSide === 'south' && camera.position.z > 5.8) shouldFade = true;
    if (wallSide === 'west' && camera.position.x < -5.2) shouldFade = true;
    if (wallSide === 'east' && camera.position.x > 6.2) shouldFade = true;
    if (wallSide === 'north' && camera.position.z < -4.2) shouldFade = true;
    const targetOpacity = shouldFade ? minOpacity : 1.0;
    groupRef.current.traverse((child) => {
      if (child.isMesh && child.material && !child.userData?.keepOpaque) {
        child.material.transparent = true;
        child.material.opacity = THREE.MathUtils.lerp(child.material.opacity, targetOpacity, 0.16);
        child.material.depthWrite = child.material.opacity > 0.45;
      }
    });
  });
  return <group ref={groupRef}>{children}</group>;
}

function HologramZoneMarker({ zone, isSelected, onSelect }) {
  const pulseRef = useRef();
  const badgeTex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createRadialGradient(w * 0.4, h * 0.35, 10, w / 2, h / 2, 95);
    grad.addColorStop(0, '#34D399'); grad.addColorStop(1, '#059669');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(w / 2 - 22, h / 2, 72, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#A7F3D0'; ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 58px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(zone.code, w / 2 - 22, h / 2 + 4);
    if (zone.subCode) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.beginPath(); ctx.roundRect(w / 2 + 24, h / 2 + 6, 118, 44, 14); ctx.fill();
      ctx.fillStyle = '#ECFDF5'; ctx.font = 'bold 21px sans-serif'; ctx.fillText(zone.subCode, w / 2 + 83, h / 2 + 28);
    }
  }, 320, 196), [zone.code, zone.subCode]);

  useEffect(() => () => badgeTex.dispose(), [badgeTex]);
  useFrame(({ clock }) => { if (pulseRef.current) { const s = 1 + Math.sin(clock.elapsedTime * 3.2) * 0.05; pulseRef.current.scale.set(s, s, 1); } });

  return (
    <group position={zone.pos} onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); onSelect(zone); }}>
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}><ringGeometry args={[0.40, 0.50, 24]} /><meshBasicMaterial color="#34D399" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}><circleGeometry args={[0.40, 24]} /><meshBasicMaterial color="#10B981" transparent opacity={isSelected ? 0.45 : 0.22} /></mesh>
      <Billboard position={[0.06, 0.36, 0]}><mesh><planeGeometry args={[0.74, 0.42]} /><meshBasicMaterial map={badgeTex} transparent depthWrite={false} /></mesh></Billboard>
    </group>
  );
}
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

// =====================================================================
// 7. 원격 멀티플레이어 성형 레고 미니피규어 · 십자가 현관문 · 엘리베이터 · 조명 트러스
// =====================================================================
function RemoteMultiplayerAvatar3F({ peer, onClickPeer }) {
  const nameTagTex = useMemo(() => {
    const isPastor = isAuthorizedPastor(peer.name, peer.office);
    return makeCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = isPastor ? 'rgba(88, 28, 135, 0.96)' : 'rgba(15, 23, 42, 0.94)';
      ctx.beginPath(); ctx.roundRect(6, 6, w - 12, h - 12, 48); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = isPastor ? '#FACC15' : '#34D399'; ctx.stroke();
      ctx.fillStyle = isPastor ? '#FACC15' : '#34D399';
      ctx.beginPath(); ctx.arc(48, h / 2, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${isPastor ? '✝ ' : ''}${peer.name || '성도'}`, w / 2 + 16, h / 2 + 2);
    }, 440, 96);
  }, [peer.name, peer.office]);

  useEffect(() => () => nameTagTex.dispose(), [nameTagTex]);

  return (
    <SharedChibiAvatar
      position={[peer.x || 0.35, 0, peer.z || 0.52]}
      targetPosition={[peer.x || 0.35, 0, peer.z || 0.52]}
      rotationY={peer.rotY || Math.PI}
      gender={peer.avatar?.gender || 'male'}
      hairStyle={peer.avatar?.hairStyle || 'm_classic'}
      isSkirt={Boolean(peer.avatar?.isSkirt)}
      hasSunglasses={Boolean(peer.avatar?.hasSunglasses)}
      isSeated={Boolean(peer.seated)}
      emote={peer.emote || null}
      shirtColor={peer.avatar?.shirtColor || '#38BDF8'}
      pantsColor={peer.avatar?.pantsColor || '#1E293B'}
      hairColor={peer.avatar?.hairColor || '#27272A'}
      nameTagTexture={nameTagTex}
      speechBubbleText={peer.chatMsg ? `${peer.name}: ${peer.chatMsg}` : null}
      onClick={(e) => { e.stopPropagation(); if (onClickPeer) onClickPeer(peer); }}
    />
  );
}

function SanctuaryRearCrossDoubleDoor({ position, playerIdxRef, forceOpen, onClickDoor }) {
  const leftLeafPivotRef = useRef(), rightLeafPivotRef = useRef();
  const slatDoorTex = useMemo(() => makeVerticalSlatDoorTexture(), []);
  const steelTex = useMemo(() => makeBrushedSteelTexture(), []);

  useEffect(() => () => { slatDoorTex.dispose(); steelTex.dispose(); }, [slatDoorTex, steelTex]);
  useFrame((_, delta) => {
    if (!leftLeafPivotRef.current || !rightLeafPivotRef.current) return;
    const [px, , pz] = playerIdxRef.current || [0, 0, 0];
    const shouldOpen = forceOpen || Math.hypot(px - position[0], pz - position[2]) < 2.25;
    leftLeafPivotRef.current.rotation.y = THREE.MathUtils.lerp(leftLeafPivotRef.current.rotation.y, shouldOpen ? 1.15 : 0, delta * 5.5);
    rightLeafPivotRef.current.rotation.y = THREE.MathUtils.lerp(rightLeafPivotRef.current.rotation.y, shouldOpen ? -1.15 : 0, delta * 5.5);
  });

  return (
    <group position={position} onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); if (onClickDoor) onClickDoor(); }}>
      <RoundedBox args={[0.16, 2.54, 0.28]} position={[-1.36, 1.27, 0]} radius={0.015} castShadow><meshPhysicalMaterial color="#334155" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[0.16, 2.54, 0.28]} position={[1.36, 1.27, 0]} radius={0.015} castShadow><meshPhysicalMaterial color="#334155" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[2.88, 0.16, 0.28]} position={[0, 2.46, 0]} radius={0.015} castShadow><meshPhysicalMaterial color="#334155" {...ABS_PLASTIC} /></RoundedBox>
      <group ref={leftLeafPivotRef} position={[-1.28, 0, 0]}>
        <group position={[0.63, 1.20, 0]}>
          <RoundedBox args={[1.26, 2.36, 0.12]} radius={0.015} castShadow><meshPhysicalMaterial map={slatDoorTex} {...ABS_PLASTIC} /></RoundedBox>
          {[-0.086, 0.086].map((cz, sideIdx) => (
            <group key={sideIdx} position={[0.63, -1.20, cz]}>
              <RoundedBox args={[0.084, 0.44, 0.042]} position={[-0.068, 1.68, 0]} radius={0.008}><meshPhysicalMaterial map={steelTex} color="#FFFFFF" metalness={0.8} roughness={0.14} clearcoat={0.9} /></RoundedBox>
              <RoundedBox args={[0.40, 0.084, 0.042]} position={[-0.22, 1.42, 0]} radius={0.008}><meshPhysicalMaterial map={steelTex} color="#FFFFFF" metalness={0.8} roughness={0.14} clearcoat={0.9} /></RoundedBox>
              <RoundedBox args={[0.084, 1.10, 0.042]} position={[-0.068, 0.83, 0]} radius={0.008}><meshPhysicalMaterial map={steelTex} color="#FFFFFF" metalness={0.8} roughness={0.14} clearcoat={0.9} /></RoundedBox>
            </group>
          ))}
        </group>
      </group>
      <group ref={rightLeafPivotRef} position={[1.28, 0, 0]}>
        <group position={[-0.63, 1.20, 0]}>
          <RoundedBox args={[1.26, 2.36, 0.12]} radius={0.015} castShadow><meshPhysicalMaterial map={slatDoorTex} {...ABS_PLASTIC} /></RoundedBox>
          {[-0.086, 0.086].map((cz, sideIdx) => (
            <group key={sideIdx} position={[-0.63, -1.20, cz]}>
              <RoundedBox args={[0.084, 0.44, 0.042]} position={[0.068, 1.68, 0]} radius={0.008}><meshPhysicalMaterial map={steelTex} color="#FFFFFF" metalness={0.8} roughness={0.14} clearcoat={0.9} /></RoundedBox>
              <RoundedBox args={[0.40, 0.084, 0.042]} position={[0.22, 1.42, 0]} radius={0.008}><meshPhysicalMaterial map={steelTex} color="#FFFFFF" metalness={0.8} roughness={0.14} clearcoat={0.9} /></RoundedBox>
              <RoundedBox args={[0.084, 1.10, 0.042]} position={[0.068, 0.83, 0]} radius={0.008}><meshPhysicalMaterial map={steelTex} color="#FFFFFF" metalness={0.8} roughness={0.14} clearcoat={0.9} /></RoundedBox>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

function AnimatedStainlessElevator3F({ position, playerIdxRef, forceOpen, onClickElevator, signTex, showRoomSigns }) {
  const leftDoorRef = useRef(), rightDoorRef = useRef(), wasOpenRef = useRef(false);
  const steelTex = useMemo(() => makeBrushedSteelTexture(), []);
  const oakTex = useMemo(() => makeLegoWoodBrickTexture('#B86B2E', '#7C4218'), []);

  useEffect(() => () => { steelTex.dispose(); oakTex.dispose(); }, [steelTex, oakTex]);
  useFrame((_, delta) => {
    if (!leftDoorRef.current || !rightDoorRef.current) return;
    const [px, , pz] = playerIdxRef.current || [0, 0, 0];
    const isOpen = forceOpen || Math.hypot(px - position[0], pz - (position[2] - 0.7)) < 2.1;
    if (isOpen && !wasOpenRef.current) { wasOpenRef.current = true; playElevatorDingSound(); }
    else if (!isOpen && wasOpenRef.current) wasOpenRef.current = false;
    leftDoorRef.current.position.x = THREE.MathUtils.lerp(leftDoorRef.current.position.x, isOpen ? -0.92 : -0.34, delta * 6.5);
    rightDoorRef.current.position.x = THREE.MathUtils.lerp(rightDoorRef.current.position.x, isOpen ? 0.92 : 0.34, delta * 6.5);
  });

  return (
    <group position={position} onClick={(e) => { e.stopPropagation(); if (onClickElevator) onClickElevator(); }}>
      <group position={[0, 0, 0.42]}>
        <RoundedBox args={[1.72, 0.06, 0.78]} position={[0, 0.03, 0]} radius={0.01}><meshPhysicalMaterial color="#F8FAFC" {...ABS_PLASTIC} /></RoundedBox>
        <RoundedBox args={[1.72, 0.06, 0.78]} position={[0, 2.18, 0]} radius={0.01}><meshBasicMaterial color="#FFFBEB" /></RoundedBox>
        <RoundedBox args={[1.72, 2.24, 0.06]} position={[0, 1.12, 0.36]} radius={0.01}><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
      </group>
      <group position={[0, 1.06, 0.04]}>
        <RoundedBox ref={leftDoorRef} args={[0.67, 2.08, 0.05]} position={[-0.34, 0, 0]} radius={0.01}><meshPhysicalMaterial map={steelTex} color="#E2E8F0" metalness={0.72} roughness={0.16} clearcoat={0.85} /></RoundedBox>
        <RoundedBox ref={rightDoorRef} args={[0.67, 2.08, 0.05]} position={[0.34, 0, 0]} radius={0.01}><meshPhysicalMaterial map={steelTex} color="#E2E8F0" metalness={0.72} roughness={0.16} clearcoat={0.85} /></RoundedBox>
      </group>
      <RoundedBox args={[0.28, 2.36, 0.24]} position={[-0.82, 1.18, 0]} radius={0.015}><meshPhysicalMaterial color="#94A3B8" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[0.28, 2.36, 0.24]} position={[0.82, 1.18, 0]} radius={0.015}><meshPhysicalMaterial color="#94A3B8" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[1.92, 0.26, 0.25]} position={[0, 2.23, 0]} radius={0.015}><meshPhysicalMaterial color="#94A3B8" {...ABS_PLASTIC} /></RoundedBox>
      {showRoomSigns && <Billboard position={[0, 2.62, 0]}><mesh><planeGeometry args={[1.22, 0.52]} /><meshBasicMaterial map={signTex} transparent /></mesh></Billboard>}
    </group>
  );
}


function DetailedBroadcastBooth3F({ position = [-6.95, 2.96, 4.15] }) {
  const monitorScreensTex = useMemo(() => {
    const multiview = makeCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#090D16'; ctx.fillRect(0, 0, w, h);
      const cams = [
        { x: 6, y: 6, label: 'CAM 1 · 강대상', bg: '#1E3A8A', live: true },
        { x: w / 2 + 3, y: 6, label: 'CAM 2 · 찬양팀', bg: '#312E81', live: false },
        { x: 6, y: h / 2 + 3, label: 'CAM 3 · 회중석', bg: '#0F172A', live: false },
        { x: w / 2 + 3, y: h / 2 + 3, label: 'CAM 4 · 풀샷', bg: '#1E293B', live: false }
      ];
      cams.forEach((c) => {
        ctx.fillStyle = c.bg; ctx.fillRect(c.x, c.y, w / 2 - 9, h / 2 - 9);
        ctx.strokeStyle = c.live ? '#EF4444' : '#475569'; ctx.lineWidth = c.live ? 4 : 2;
        ctx.strokeRect(c.x, c.y, w / 2 - 9, h / 2 - 9);
        ctx.fillStyle = c.live ? '#EF4444' : '#94A3B8'; ctx.font = 'bold 14px sans-serif';
        ctx.fillText(c.label, c.x + 8, c.y + 20);
      });
    }, 256, 160);

    const liveSub = makeCanvasTexture((ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#1E3A8A'); grad.addColorStop(1, '#0F172A');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#EF4444'; ctx.fillRect(10, 10, 56, 20);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 12px sans-serif'; ctx.fillText('● LIVE', 16, 24);
      ctx.fillStyle = '#FDE047'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('주일 대예배 송출 중', w / 2, 82);
      ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 14px sans-serif';
      ctx.fillText('좋은나무교회 미디어팀', w / 2, 114);
    }, 256, 160);

    const mixerEq = makeCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#090D16'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const barH = 26 + ((i * 23) % 92);
        const bx = 12 + i * 15;
        ctx.fillStyle = barH > 95 ? '#EF4444' : barH > 70 ? '#FACC15' : '#22C55E';
        ctx.fillRect(bx, h - 18 - barH, 10, barH);
      }
      ctx.fillStyle = '#38BDF8'; ctx.font = 'bold 13px monospace';
      ctx.fillText('AUDIO MIXER · 48kHz', 12, 22);
    }, 256, 160);

    return { multiview, liveSub, mixerEq };
  }, []);

  useEffect(() => () => {
    monitorScreensTex.multiview.dispose();
    monitorScreensTex.liveSub.dispose();
    monitorScreensTex.mixerEq.dispose();
  }, [monitorScreensTex]);

  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      {/* 메인 방송 데스크 (라운드 상판 + 케이블 덕트 + 다크 프레임) */}
      <RoundedBox args={[2.15, 0.72, 0.78]} position={[0, 0.36, 0]} radius={0.03} castShadow>
        <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.15} />
      </RoundedBox>
      <RoundedBox args={[2.24, 0.08, 0.86]} position={[0, 0.74, 0]} radius={0.02} castShadow>
        <meshStandardMaterial color="#B86B2E" roughness={0.35} />
      </RoundedBox>

      {/* 트리플 방송 모니터 3대 (멀티뷰 · LIVE 송출 · 오디오 EQ) */}
      {[
        { mx: -0.66, ry: 0.22, tex: monitorScreensTex.multiview },
        { mx: 0.0, ry: 0, tex: monitorScreensTex.liveSub },
        { mx: 0.66, ry: -0.22, tex: monitorScreensTex.mixerEq }
      ].map((m, idx) => (
        <group key={idx} position={[m.mx, 1.06, -0.18]} rotation={[0, m.ry, 0]}>
          <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.025, 0.04, 0.22, 8]} /><meshStandardMaterial color="#334155" metalness={0.6} /></mesh>
          <RoundedBox args={[0.58, 0.36, 0.04]} radius={0.015} castShadow><meshStandardMaterial color="#0F172A" roughness={0.3} /></RoundedBox>
          <mesh position={[0, 0, 0.022]}><planeGeometry args={[0.53, 0.31]} /><meshBasicMaterial map={m.tex} /></mesh>
          <mesh position={[0, 0, -0.022]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.53, 0.31]} /><meshStandardMaterial color="#1E293B" roughness={0.4} /></mesh>
        </group>
      ))}

      {/* 디지털 오디오 믹싱 콘솔 (페이더 8채널 + LED 레벨 미터) */}
      <group position={[0, 0.80, 0.16]} rotation={[0.14, 0, 0]}>
        <RoundedBox args={[0.92, 0.07, 0.38]} radius={0.015}><meshStandardMaterial color="#0F172A" roughness={0.35} /></RoundedBox>
        {[-0.35, -0.25, -0.15, -0.05, 0.05, 0.15, 0.25, 0.35].map((fx, fi) => (
          <group key={fi} position={[fx, 0.045, 0.05]}>
            <mesh><boxGeometry args={[0.018, 0.01, 0.18]} /><meshBasicMaterial color="#334155" /></mesh>
            <mesh position={[0, 0.012, ((fi % 3) - 1) * 0.04]}><boxGeometry args={[0.036, 0.02, 0.028]} /><meshStandardMaterial color={fi === 7 ? '#EF4444' : '#E2E8F0'} /></mesh>
            <mesh position={[0, 0.008, -0.12]}><boxGeometry args={[0.022, 0.008, 0.022]} /><meshBasicMaterial color={fi % 2 === 0 ? '#22C55E' : '#FACC15'} /></mesh>
          </group>
        ))}
      </group>

      {/* 스튜디오 모니터 스피커 좌·우 2대 */}
      {[-0.98, 0.98].map((sx, si) => (
        <group key={si} position={[sx, 0.94, -0.08]}>
          <RoundedBox args={[0.20, 0.30, 0.22]} radius={0.02} castShadow><meshStandardMaterial color="#18181B" roughness={0.4} /></RoundedBox>
          <mesh position={[0, -0.05, 0.112]}><circleGeometry args={[0.065, 14]} /><meshStandardMaterial color="#FACC15" roughness={0.35} /></mesh>
          <mesh position={[0, 0.07, 0.112]}><circleGeometry args={[0.032, 12]} /><meshStandardMaterial color="#475569" /></mesh>
        </group>
      ))}

      {/* ON AIR 빨간 발광 사인보드 */}
      <group position={[0, 1.48, -0.20]}>
        <RoundedBox args={[0.56, 0.18, 0.07]} radius={0.02}>
          <meshStandardMaterial color="#DC2626" emissive="#EF4444" emissiveIntensity={1.5} roughness={0.2} />
        </RoundedBox>
      </group>

      {/* PTZ 예배 중계 카메라 & 삼각대 (본당 강대상 방향 조준 + 빨간 탈리 램프) */}
      <group position={[1.28, 0, -0.20]} rotation={[0, -0.45, 0]}>
        <mesh position={[0, 0.56, 0]}><cylinderGeometry args={[0.028, 0.04, 1.12, 8]} /><meshStandardMaterial color="#18181B" metalness={0.6} /></mesh>
        <RoundedBox args={[0.22, 0.18, 0.34]} position={[0, 1.18, 0]} radius={0.02} castShadow><meshStandardMaterial color="#0F172A" roughness={0.3} /></RoundedBox>
        <mesh position={[0, 1.18, -0.20]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.065, 0.055, 0.12, 14]} /><meshStandardMaterial color="#334155" metalness={0.8} roughness={0.15} /></mesh>
        <mesh position={[0, 1.29, -0.12]}><sphereGeometry args={[0.025, 10, 10]} /><meshBasicMaterial color="#EF4444" /></mesh>
      </group>
    </group>
  );
}

function SanctuaryStageLightingTruss() {
  const spotlightPositions = [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6];
  return (
    <group position={[-0.2, 4.42, -3.15]}>
      {[-3.4, -1.2, 1.2, 3.4].map((hx, idx) => (
        <mesh key={`hanger_${idx}`} position={[hx, 0.52, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 1.04, 6]} />
          <meshStandardMaterial color="#334155" roughness={0.25} />
        </mesh>
      ))}
      <RoundedBox args={[9.2, 0.08, 0.08]} position={[0, 0.14, 0]} radius={0.01}><meshPhysicalMaterial color="#18181B" {...ABS_PLASTIC} /></RoundedBox>
      {spotlightPositions.map((sx, sIdx) => (
        <group key={`spot_${sIdx}`} position={[sx, -0.14, 0]} rotation={[0.42, (sIdx % 3 - 1) * 0.15, 0]}>
          <mesh><cylinderGeometry args={[0.085, 0.07, 0.22, 10]} /><meshPhysicalMaterial color="#18181B" {...ABS_PLASTIC} /></mesh>
          <mesh position={[0, -0.112, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.075, 10]} /><meshBasicMaterial color={sIdx % 2 === 0 ? '#FEF08A' : '#FFFBEB'} /></mesh>
        </group>
      ))}
      {[-2.85, 2.85].map((spkX, spkIdx) => (
        <SafeLegoGlb
          key={spkIdx}
          url="/models/lego_stage_speaker.glb"
          position={[spkX, -0.92, 0.08]}
          rotation={[0.22, 0, 0]}
          scale={1.0}
          fallback={<RoundedBox args={[0.68, 0.78, 0.48]} position={[spkX, -0.58, 0.08]} rotation={[0.24, 0, 0]} radius={0.02}><meshPhysicalMaterial color="#18181B" {...ABS_PLASTIC} /></RoundedBox>}
        />
      ))}
    </group>
  );
}

// =====================================================================
// 8. 3층 레고 모듈러 대예배당 디오라마 (성형 LegoMinifigure 35명 · ABS PBR)
// =====================================================================
function SanctuaryMasterpieceDiorama({
  activeZoneId, onSelectZone, seatedInfo, onSitOnPew, onOpenSermonVideo, onOpenPraiseVideo,
  onOpenOfferingModal, onOpenBannerEditModal, onSelectNpcForChat, bannerConfig, sermonTitle,
  activeNpcChatIdx, showRoomSigns, playerIdxRef, isCrossDoorForcedOpen, isElevatorModalOpen,
  remotePeers, onSelectRemotePeer, holyLightEvent, completedQuests, placedProps, isBuilderMode, onRemovePlacedProp
}) {
  const oakWoodTex = useMemo(() => makeLegoWoodBrickTexture('#B86B2E', '#7C4218'), []);
  const stageWoodTex = useMemo(() => makeLegoWoodBrickTexture('#D4924F', '#9A5E24'), []);
  const floorTileTex = useMemo(() => makeLegoSanctuaryTileTexture(), []);
  const blockWallTex = useMemo(() => makeLegoWallBrickTexture('#F3E5AB', '#D4C386'), []);
  const hallwayMarbleTex = useMemo(() => makeHallwayMarbleTexture(), []);
  const crystalGlassTex = useMemo(() => makeCrystalClearGlassTexture(), []);

  const wallTopStuds = useMemo(() => {
    const pts = [];
    for (let x = -8.0; x <= 8.0; x += 0.50) pts.push([x, 5.23, -6.85]);
    for (let z = -6.2; z <= 10.6; z += 0.58) { pts.push([-8.2, 4.83, z]); pts.push([8.2, 4.83, z]); }
    return pts;
  }, []);

  const pewTopStuds = useMemo(() => {
    const pts = [];
    PEW_ROWS.forEach((rz) => {
      PEW_COLS.forEach((col) => {
        const count = col.colId === 'C' ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const sx = col.x - col.width * 0.36 + (i / (count - 1)) * (col.width * 0.72);
          pts.push([sx, 0.95, rz + 0.22]);
        }
      });
    });
    return pts;
  }, []);

  const stageEdgeStuds = useMemo(() => {
    const pts = [];
    for (let x = -6.8; x <= 7.6; x += 0.50) pts.push([x, 0.51, -3.38]);
    return pts;
  }, []);

  const welcomeCoverTex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(6, 6, w - 12, h - 12, 18); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#E2E8F0'; ctx.stroke();
    ctx.fillStyle = '#1E293B'; ctx.font = '900 44px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('좋은나무교회', w / 2, h / 2 - 14); ctx.fillText('환영합니다', w / 2, h / 2 + 40);
  }, 512, 180), []);

  const [customLeftBannerTex, setCustomLeftBannerTex] = useState(null);
  const [customRightBannerTex, setCustomRightBannerTex] = useState(null);

  useEffect(() => {
    if (bannerConfig?.leftImgUrl) {
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => { const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true; setCustomLeftBannerTex(tex); };
      img.src = bannerConfig.leftImgUrl;
    } else setCustomLeftBannerTex(null);
    if (bannerConfig?.rightImgUrl) {
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => { const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true; setCustomRightBannerTex(tex); };
      img.src = bannerConfig.rightImgUrl;
    } else setCustomRightBannerTex(null);
  }, [bannerConfig?.leftImgUrl, bannerConfig?.rightImgUrl]);

  const defaultLeftBannerTex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(0.55, '#F8FAFC'); grad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, w - 20, h - 20);
    const lines = (bannerConfig?.leftText || '온 땅의\n구주\n예수 그리스도').split('\n');
    ctx.fillStyle = '#1E293B'; ctx.font = '900 44px serif'; ctx.textAlign = 'center';
    lines.forEach((ln, i) => ctx.fillText(ln, w / 2, 200 + i * 70));
  }, 320, 600), [bannerConfig?.leftText]);

  const defaultRightBannerTex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#064E3B'); grad.addColorStop(1, '#047857');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 8; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#FDE68A'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('GOOD TREE VISION', w / 2, 85);
    const lines = (bannerConfig?.rightText || '말씀과 기도로\n거룩하여지는\n좋은나무교회').split('\n');
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 44px serif';
    lines.forEach((ln, i) => ctx.fillText(ln, w / 2, 215 + i * 72));
  }, 320, 600), [bannerConfig?.rightText]);

  const bigScreenTex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1E3A8A'); grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)'; ctx.lineWidth = 8; ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#FDE047'; ctx.font = '900 36px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('김포 좋은나무교회 주일 대예배', w / 2, 108);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 62px serif'; ctx.fillText(sermonTitle || '기적이 상식이 되는 5일의 기도', w / 2, 240);
    ctx.fillStyle = '#93C5FD'; ctx.font = 'bold 30px sans-serif'; ctx.fillText('목사님 · 찬양팀 · 스크린 클릭 시 유튜브 영상이 상영됩니다', w / 2, 365);
  }, 1024, 420), [sermonTitle]);

  const signs = useMemo(() => ({
    offering: makeRoomSignTexture('감사/기도함', '클릭하여 감사·기도제목 올리기', '#F59E0B'),
    praiseTeam: makeRoomSignTexture('찬양팀 (전도사님 인도)', '클릭 시 찬양 영상 / 함께 찬양', '#EC4899'),
    pastor: makeRoomSignTexture('강대상 · 이성현 담임목사', '클릭 시 매일예배 설교 / 축도 받기', '#0284C7'),
    repPrayer: makeRoomSignTexture('대표기도석 (좌측)', '예배 대표기도 미니 강대상', '#10B981'),
    broadcast: makeRoomSignTexture('테라스 방송실', '음향·자막·카메라 컨트롤 부스', '#38BDF8'),
    rearDoor: makeRoomSignTexture('스틸 십자가 현관문', '다가가면 열림 · 복도 & 엘베 연결', '#D97706'),
    elevator3F: makeRoomSignTexture('3F 엘리베이터', '자동문 개폐 · 전 층(1F~7F) 이동', '#10B981')
  }), []);

  useEffect(() => () => {
    [oakWoodTex, stageWoodTex, floorTileTex, blockWallTex, hallwayMarbleTex, crystalGlassTex, welcomeCoverTex, defaultLeftBannerTex, defaultRightBannerTex, bigScreenTex].forEach((t) => t.dispose());
    Object.values(signs).forEach((t) => t.dispose());
  }, [oakWoodTex, stageWoodTex, floorTileTex, blockWallTex, hallwayMarbleTex, crystalGlassTex, welcomeCoverTex, defaultLeftBannerTex, defaultRightBannerTex, bigScreenTex, signs]);

  return (
    <group>
      {/* 0. 유광 블랙 레고 모듈러 베이스 & 본당 바닥 */}
      <RoundedBox args={[19.8, 0.36, 20.6]} position={[0, -0.22, 1.4]} radius={0.04} receiveShadow>
        <meshPhysicalMaterial color="#18181B" roughness={0.18} metalness={0.10} clearcoat={0.85} clearcoatRoughness={0.14} />
      </RoundedBox>
      <RoundedBox args={[18.8, 0.14, 18.2]} position={[0, -0.07, -0.2]} radius={0.02} receiveShadow>
        <meshStandardMaterial map={floorTileTex} roughness={0.32} metalness={0.06} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[AISLE_X_LEFT, 0.006, 1.3]} receiveShadow><planeGeometry args={[1.15, 9.6]} /><meshPhysicalMaterial color="#475569" roughness={0.2} clearcoat={0.65} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[AISLE_X_RIGHT, 0.006, 1.3]} receiveShadow><planeGeometry args={[1.15, 9.6]} /><meshPhysicalMaterial color="#475569" roughness={0.2} clearcoat={0.65} /></mesh>

      {(placedProps || []).map((prop) => <SanctuaryPlacedProp3D key={prop.id} prop={prop} isBuilderMode={isBuilderMode} onRemove={onRemovePlacedProp} />)}

      {/* 벽면 레고 랜턴 */}
      {[-4.2, -0.5, 3.2].map((lz, i) => (
        <React.Fragment key={`wall_lan_${i}`}>
          {[-7.95, 7.95].map((lx, sIdx) => (
            <group key={`lan_${i}_${sIdx}`} position={[lx, 2.25, lz]}>
              <RoundedBox args={[0.18, 0.06, 0.18]} position={[0, 0.16, 0]} radius={0.01}><meshPhysicalMaterial color="#451A03" {...ABS_PLASTIC} /></RoundedBox>
              <RoundedBox args={[0.20, 0.26, 0.20]} radius={0.02}><meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={1.3} roughness={0.15} /></RoundedBox>
              <RoundedBox args={[0.22, 0.05, 0.22]} position={[0, -0.15, 0]} radius={0.01}><meshPhysicalMaterial color="#451A03" {...ABS_PLASTIC} /></RoundedBox>
            </group>
          ))}
        </React.Fragment>
      ))}

      {/* 레고 감사/기도함 */}
      <group position={[4.25, 0, 6.95]} rotation={[0, Math.PI, 0]} onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); if (onOpenOfferingModal) onOpenOfferingModal(); }}>
        <SafeLegoGlb url="/models/lego_offering_box.glb" position={[-0.36, 0, 0]} scale={1.05} />
        <group position={[0.36, 0, 0]}>
          <RoundedBox args={[0.68, 0.78, 0.44]} position={[0, 0.39, 0]} radius={0.02} castShadow><meshStandardMaterial map={oakWoodTex} roughness={0.38} /></RoundedBox>
          {[[-0.18, '#FFFFFF'], [-0.06, '#FEF08A'], [0.06, '#FBCFE8'], [0.18, '#BAE6FD']].map(([ex, ecol], ei) => (
            <RoundedBox key={ei} args={[0.10, 0.20, 0.03]} position={[ex, 0.88, 0]} rotation={[0.18, 0, 0]} radius={0.005}><meshPhysicalMaterial color={ecol} {...ABS_PLASTIC} /></RoundedBox>
          ))}
        </group>
        <QuestExclamationMarker position={[0, 1.52, 0]} completed={Boolean(completedQuests?.submit_offering)} />
        {showRoomSigns && <Billboard position={[0, 1.98, 0]}><mesh><planeGeometry args={[1.18, 0.50]} /><meshBasicMaterial map={signs.offering} transparent /></mesh></Billboard>}
      </group>

      {/* 2. 레고 강단 + 고해상도 스크린 + 표어 배너 + GLB 강대상/악기 */}
      <group position={[-0.6, 0, -5.2]}>
        <RoundedBox args={[14.8, 0.48, 3.4]} position={[1.0, 0.24, 0.15]} radius={0.02} castShadow receiveShadow><meshStandardMaterial map={stageWoodTex} roughness={0.36} /></RoundedBox>
        <RoundedBox args={[14.8, 0.24, 0.34]} position={[1.0, 0.12, 1.98]} radius={0.02} castShadow receiveShadow><meshStandardMaterial map={stageWoodTex} roughness={0.36} /></RoundedBox>

        <SmartCutawayWall wallSide="north">
          <RoundedBox args={[18.8, 5.2, 0.26]} position={[0.6, 2.6, -1.65]} radius={0.02} receiveShadow><meshStandardMaterial map={blockWallTex} roughness={0.42} /></RoundedBox>
          <RoundedBox args={[4.4, 1.65, 0.12]} position={[0.4, 1.30, -1.52]} radius={0.015}><meshPhysicalMaterial color="#1E3A5F" {...ABS_PLASTIC} /></RoundedBox>
          <group position={[0.4, 3.22, -1.46]} onClick={(e) => { e.stopPropagation(); if (onOpenSermonVideo) onOpenSermonVideo(); }}>
            <RoundedBox args={[5.05, 2.22, 0.10]} radius={0.02} castShadow><meshPhysicalMaterial color="#18181B" {...ABS_PLASTIC} /></RoundedBox>
            <mesh position={[0, 0, 0.055]}><planeGeometry args={[4.90, 2.08]} /><meshBasicMaterial map={bigScreenTex} /></mesh>
          </group>
        </SmartCutawayWall>

        {[{ bx: -2.35, tex: customLeftBannerTex || defaultLeftBannerTex }, { bx: 3.15, tex: customRightBannerTex || defaultRightBannerTex }].map((bItem, bIdx) => (
          <group key={`banner_${bIdx}`} position={[bItem.bx, 1.42, -1.25]} onClick={(e) => { e.stopPropagation(); if (onOpenBannerEditModal) onOpenBannerEditModal(); }}>
            <RoundedBox args={[0.84, 1.92, 0.05]} radius={0.015} castShadow><meshPhysicalMaterial color="#FFFFFF" {...ABS_PLASTIC} /></RoundedBox>
            <mesh position={[0, 0, 0.03]}><planeGeometry args={[0.78, 1.85]} /><meshBasicMaterial map={bItem.tex} /></mesh>
          </group>
        ))}

        {/* 중앙 레고 강대상 + 2단 발판 */}
        <group position={[0.4, 0.48, -0.05]} onClick={(e) => { e.stopPropagation(); if (onOpenSermonVideo) onOpenSermonVideo(); }}>
          <RoundedBox args={[1.18, 0.20, 0.72]} position={[0, 0.10, -0.47]} radius={0.02} castShadow><meshStandardMaterial map={oakWoodTex} roughness={0.38} /></RoundedBox>
          <RoundedBox args={[0.96, 0.18, 0.56]} position={[0, 0.29, -0.47]} radius={0.02} castShadow><meshPhysicalMaterial color="#8C1515" {...ABS_PLASTIC} /></RoundedBox>
          <SafeLegoGlb url="/models/lego_pulpit.glb" position={[0, 0, 0]} scale={0.92} />
        </group>

        {/* 좌측 대표기도 미니 강대상 + 황금 십자가 스탠드 */}
        <group position={[-4.05, 0.48, 0.80]} rotation={[0, 0.12, 0]}>
          <RoundedBox args={[0.88, 0.18, 0.56]} position={[0, 0.09, -0.48]} radius={0.02} castShadow><meshStandardMaterial map={oakWoodTex} roughness={0.38} /></RoundedBox>
          <RoundedBox args={[0.72, 0.16, 0.44]} position={[0, 0.26, -0.48]} radius={0.02} castShadow><meshPhysicalMaterial color="#8C1515" {...ABS_PLASTIC} /></RoundedBox>
          <SafeLegoGlb url="/models/lego_pulpit.glb" position={[0, 0, 0]} scale={0.68} />
        </group>

        <SafeLegoGlb url="/models/lego_cross_stand.glb" position={[-5.35, 0.48, -0.65]} scale={0.92} />
        <BotanicalMultiLeafPlant position={[-6.05, 0.48, 0.95]} variant="ficus_tree" scale={0.92} />
        <BotanicalMultiLeafPlant position={[7.45, 0.48, 0.95]} variant="ficus_tree" scale={0.92} />

        {/* 우측 듀얼 신디사이저 · 그랜드 피아노 (정방향 0도 회전 + 앞줄 간격 확보) · 드럼 세트 */}
        <group position={[4.75, 0.0, 2.28]}>
          <SafeLegoGlb url="/models/lego_dual_synth.glb" position={[0, 0, 0]} scale={1.0} />
          <SafeLegoGlb url="/models/lego_grand_piano.glb" position={[1.72, 0, -0.05]} rotation={[0, 0, 0]} scale={0.96} />
        </group>

        <group position={[5.85, 0.48, -0.25]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><circleGeometry args={[1.28, 24]} /><meshStandardMaterial color="#1E293B" roughness={0.35} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}><ringGeometry args={[1.16, 1.23, 24]} /><meshBasicMaterial color="#FACC15" /></mesh>
          {/* 드러머 전용 원형 드럼 의자 (드럼 뒤쪽 분리 배치) */}
          <group position={[0.13, 0, -0.63]}>
            <mesh position={[0, 0.20, 0]}><cylinderGeometry args={[0.035, 0.05, 0.36, 10]} /><meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} /></mesh>
            <mesh position={[0, 0.40, 0]}><cylinderGeometry args={[0.20, 0.19, 0.08, 16]} /><meshStandardMaterial color="#18181B" roughness={0.4} /></mesh>
          </group>
          <SafeLegoGlb url="/models/lego_drum_kit.glb" position={[0, 0.02, 0.12]} scale={1.12} />
        </group>
      </group>

      <SanctuaryStageLightingTruss />

      {/* 3. 좌측 레고 벽 & 테라스 방송실 */}
      <SmartCutawayWall wallSide="west" minOpacity={0.12}>
        <group>
          <RoundedBox args={[0.26, 4.8, 21.0]} position={[-8.2, 2.4, 1.5]} radius={0.02} receiveShadow><meshStandardMaterial map={blockWallTex} roughness={0.42} /></RoundedBox>
          <RoundedBox args={[1.75, 0.42, 12.6]} position={[-7.15, 2.75, 0.6]} radius={0.02} castShadow><meshStandardMaterial map={blockWallTex} roughness={0.42} /></RoundedBox>
          <mesh position={[-6.30, 3.24, 0.6]}><boxGeometry args={[0.04, 0.68, 12.4]} /><meshBasicMaterial map={crystalGlassTex} transparent opacity={0.62} /></mesh>
          <DetailedBroadcastBooth3F position={[-6.95, 2.96, 4.15]} />
        </group>
      </SmartCutawayWall>

      {/* 4. 우측 벽 · 십자가 현관문 · 외부 복도 엘리베이터 · 4층 통유리 & 양면 TV */}
      <SmartCutawayWall wallSide="east" minOpacity={0.12}>
        <RoundedBox args={[0.26, 4.8, 21.0]} position={[8.2, 2.4, 1.5]} radius={0.02} receiveShadow><meshStandardMaterial map={blockWallTex} roughness={0.42} /></RoundedBox>
      </SmartCutawayWall>

      <SanctuaryRearCrossDoubleDoor position={[0, 0, 7.45]} playerIdxRef={playerIdxRef} forceOpen={isCrossDoorForcedOpen} onClickDoor={() => onSelectZone(ZONES_3F[6])} />
      {showRoomSigns && <Billboard position={[0, 2.75, 7.25]}><mesh onClick={(e) => { e.stopPropagation(); onSelectZone(ZONES_3F[6]); }}><planeGeometry args={[1.28, 0.54]} /><meshBasicMaterial map={signs.rearDoor} transparent /></mesh></Billboard>}

      <group position={[0, 0, 9.25]}>
        <RoundedBox args={[16.4, 0.22, 3.8]} position={[0, -0.09, 0]} radius={0.02} receiveShadow><meshPhysicalMaterial map={hallwayMarbleTex} {...ABS_PLASTIC} /></RoundedBox>
        <AnimatedStainlessElevator3F position={[0, 0.02, 1.35]} playerIdxRef={playerIdxRef} forceOpen={isElevatorModalOpen} onClickElevator={() => onSelectZone(ZONES_3F[7])} signTex={signs.elevator3F} showRoomSigns={showRoomSigns} />
      </group>

      <SmartCutawayWall wallSide="south" minOpacity={0.16}>
        <RoundedBox args={[6.8, 2.7, 0.26]} position={[-4.8, 1.35, 7.45]} radius={0.02}><meshStandardMaterial map={blockWallTex} roughness={0.45} /></RoundedBox>
        <RoundedBox args={[6.8, 2.7, 0.26]} position={[4.8, 1.35, 7.45]} radius={0.02}><meshStandardMaterial map={blockWallTex} roughness={0.45} /></RoundedBox>
        <RoundedBox args={[2.6, 2.5, 0.26]} position={[-6.9, 3.95, 7.45]} radius={0.02}><meshStandardMaterial map={blockWallTex} roughness={0.45} /></RoundedBox>
        <RoundedBox args={[2.6, 2.5, 0.26]} position={[6.9, 3.95, 7.45]} radius={0.02}><meshStandardMaterial map={blockWallTex} roughness={0.45} /></RoundedBox>
        <RoundedBox args={[16.4, 0.38, 2.1]} position={[0, 2.75, 6.4]} radius={0.02}><meshStandardMaterial map={blockWallTex} roughness={0.45} /></RoundedBox>
        {/* 4층 발코니 난간 유리 */}
        <mesh position={[0, 3.24, 5.38]} userData={{ keepOpaque: true }}><planeGeometry args={[15.8, 0.68]} /><meshBasicMaterial map={crystalGlassTex} transparent opacity={0.55} side={THREE.DoubleSide} /></mesh>
        {/* 4층 중앙 양면 TV */}
        <group position={[0, 2.92, 5.26]} onClick={(e) => { e.stopPropagation(); if (onOpenSermonVideo) onOpenSermonVideo(); }}>
          <RoundedBox args={[2.05, 1.12, 0.12]} radius={0.02} castShadow userData={{ keepOpaque: true }}><meshStandardMaterial color="#18181B" roughness={0.3} /></RoundedBox>
          <mesh position={[0, 0, -0.065]} rotation={[0, Math.PI, 0]} userData={{ keepOpaque: true }}><planeGeometry args={[1.92, 0.98]} /><meshBasicMaterial map={bigScreenTex} /></mesh>
          <mesh position={[0, 0, 0.065]} userData={{ keepOpaque: true }}><planeGeometry args={[1.92, 0.98]} /><meshBasicMaterial map={bigScreenTex} /></mesh>
        </group>

        {/* 4층 영유아 예배실 파노라마 창문 프레임 & 멀티 멀리온 구성 회귀 */}
        <group position={[0, 3.98, 7.42]} userData={{ keepOpaque: true }}>
          {/* 상·하단 원목/다크 알루미늄 창틀 */}
          <mesh position={[0, 1.02, 0]} userData={{ keepOpaque: true }}><boxGeometry args={[11.3, 0.12, 0.18]} /><meshStandardMaterial color="#334155" roughness={0.35} /></mesh>
          <mesh position={[0, -0.98, 0]} userData={{ keepOpaque: true }}><boxGeometry args={[11.3, 0.12, 0.18]} /><meshStandardMaterial color="#334155" roughness={0.35} /></mesh>
          {/* 가로 트랜섬 바 */}
          <mesh position={[0, 0.36, 0]} userData={{ keepOpaque: true }}><boxGeometry args={[11.2, 0.06, 0.12]} /><meshStandardMaterial color="#475569" roughness={0.35} /></mesh>
          {/* 6분할 세로 창문 멀리온 기둥 */}
          {[-5.55, -3.7, -1.85, 0, 1.85, 3.7, 5.55].map((mx, mi) => (
            <mesh key={`win_mul_${mi}`} position={[mx, 0.02, 0]} userData={{ keepOpaque: true }}>
              <boxGeometry args={[0.09, 2.02, 0.14]} />
              <meshStandardMaterial color="#334155" roughness={0.35} />
            </mesh>
          ))}
          {/* 4층 내부 따뜻한 자모실 안쪽 벽 & 조명 깊이감 */}
          <mesh position={[0, 0.02, 0.55]} userData={{ keepOpaque: true }}>
            <planeGeometry args={[11.2, 2.0]} />
            <meshStandardMaterial color="#FEF3C7" emissive="#F59E0B" emissiveIntensity={0.22} roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          {/* 투명 유리창 */}
          <mesh position={[0, 0.02, -0.02]} userData={{ keepOpaque: true }}>
            <planeGeometry args={[11.1, 1.94]} />
            <meshBasicMaterial map={crystalGlassTex} transparent opacity={0.48} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      </SmartCutawayWall>

      {/* 5. 레고 원목 장의자 3열 x 6줄 */}
      {PEW_ROWS.map((rz, rIdx) =>
        PEW_COLS.map((col) => {
          const pewKey = `${col.colId}_${rIdx}`;
          const hasWelcomeCover = (col.colId === 'L' && (rIdx === 3 || rIdx === 4)) || (col.colId === 'C' && (rIdx === 1 || rIdx === 2));
          const isCurrentSeatedPew = seatedInfo && Math.abs(seatedInfo.z - (rz - 0.08)) < 0.25 && Math.abs(seatedInfo.x - col.x) < col.width * 0.6;

          return (
            <group
              key={pewKey}
              position={[col.x, 0, rz]}
              onClick={(e) => {
                if (isBuilderMode) return;
                e.stopPropagation();
                playLegoSnapSound();
                const clickX = Math.max(col.x - col.width * 0.36, Math.min(col.x + col.width * 0.36, e.point.x));
                onSitOnPew({ x: clickX, z: rz - 0.08, rowLabel: `${rIdx + 1}열 ${col.name}` });
              }}
            >
              <RoundedBox args={[col.width - 0.10, 0.09, 0.44]} position={[0, 0.36, -0.04]} radius={0.015} castShadow receiveShadow><meshStandardMaterial map={oakWoodTex} roughness={0.38} /></RoundedBox>
              <RoundedBox args={[col.width - 0.16, 0.05, 0.38]} position={[0, 0.42, -0.05]} radius={0.015} receiveShadow><meshPhysicalMaterial color="#8C1515" {...ABS_PLASTIC} /></RoundedBox>
              <RoundedBox args={[col.width - 0.14, 0.28, 0.06]} position={[0, 0.18, 0.10]} radius={0.015}><meshStandardMaterial map={oakWoodTex} roughness={0.38} /></RoundedBox>

              <group position={[0, 0.64, 0.20]}>
                <RoundedBox args={[col.width, 0.56, 0.09]} radius={0.018} castShadow receiveShadow><meshPhysicalMaterial map={oakWoodTex} color={isCurrentSeatedPew ? '#FEF08A' : '#FFFFFF'} {...ABS_PLASTIC} /></RoundedBox>
                <RoundedBox args={[col.width - 0.28, 0.03, 0.11]} position={[0, -0.14, 0.09]} radius={0.008}><meshPhysicalMaterial color="#78350F" {...ABS_PLASTIC} /></RoundedBox>
                {hasWelcomeCover && (
                  <group position={[col.colId === 'C' ? 0.65 : -0.25, 0.16, 0]}>
                    <RoundedBox args={[0.86, 0.24, 0.12]} radius={0.015}><meshPhysicalMaterial color="#FFFFFF" {...ABS_PLASTIC} /></RoundedBox>
                    <mesh position={[0, 0, 0.065]}><planeGeometry args={[0.82, 0.21]} /><meshBasicMaterial map={welcomeCoverTex} /></mesh>
                    <mesh position={[0, 0, -0.065]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.82, 0.21]} /><meshBasicMaterial map={welcomeCoverTex} /></mesh>
                  </group>
                )}
              </group>
              {[-col.width / 2 + 0.05, col.width / 2 - 0.05].map((ax, ai) => (
                <group key={ai} position={[ax, 0, 0]}>
                  <RoundedBox args={[0.10, 0.56, 0.48]} position={[0, 0.28, 0]} radius={0.03} castShadow><meshPhysicalMaterial color="#78350F" {...ABS_PLASTIC} /></RoundedBox>
                  <mesh position={[0, 0.57, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.052, 0.052, 0.48, 12]} /><meshPhysicalMaterial color="#582A12" {...ABS_PLASTIC} /></mesh>
                </group>
              ))}
            </group>
          );
        })
      )}

      <LegoGiantChristmasTree position={[-6.45, 0.48, -4.45]} scale={0.92} showGifts={true} />
      <LegoGiantChristmasTree position={[7.05, 0.48, -4.45]} scale={0.92} showGifts={true} />
      <LegoGiftBoxCluster position={[-0.2, 0.48, -4.65]} scale={0.75} />
      <LegoCandyCane position={[-2.15, 0.48, -3.55]} rotationY={0.25} scale={0.82} />
      <LegoCandyCane position={[2.25, 0.48, -3.55]} rotationY={Math.PI - 0.25} scale={0.82} />
      <LegoGarlandString start={[-6.8, 3.05, 5.34]} end={[-1.1, 3.05, 5.34]} sag={0.22} bulbs={10} />
      <LegoGarlandString start={[1.1, 3.05, 5.34]} end={[6.8, 3.05, 5.34]} sag={0.22} bulbs={10} />
      <LegoGarlandString start={[-6.5, 4.35, -3.15]} end={[6.1, 4.35, -3.15]} sag={0.25} bulbs={16} />
      <LegoChristmasWreath position={[-0.65, 1.55, 7.36]} rotation={[0, Math.PI, 0]} scale={0.68} />
      <LegoChristmasWreath position={[0.65, 1.55, 7.36]} rotation={[0, Math.PI, 0]} scale={0.68} />
      <LegoSnowman position={[-3.2, 0.02, 8.85]} rotationY={0.45} scale={0.76} />
      <LegoSnowman position={[3.2, 0.02, 8.85]} rotationY={-0.45} scale={0.76} />

      {/* 단일 드로우콜 레고 스터드 */}
      <LegoStudGrid positions={wallTopStuds} color="#E5D392" radius={0.095} height={0.06} />
      <LegoStudGrid positions={pewTopStuds} color="#B45309" radius={0.07} height={0.05} />
      <LegoStudGrid positions={stageEdgeStuds} color="#D4924F" radius={0.09} height={0.055} />

      {/* 6. 35명 정품 성형 레고 미니피규어 NPC + 퀘스트 마커 */}
      <QuestExclamationMarker position={[PASTOR_NPC.x, PASTOR_NPC.y + 1.52, PASTOR_NPC.z]} completed={Boolean(completedQuests?.receive_blessing)} />
      <QuestExclamationMarker position={[PRAISE_TEAM_5_NPCS[0].x, PRAISE_TEAM_5_NPCS[0].y + 1.46, PRAISE_TEAM_5_NPCS[0].z]} completed={Boolean(completedQuests?.watch_praise)} />

      <SharedChibiAvatar
        position={[BROADCAST_ENGINEER_NPC.x, BROADCAST_ENGINEER_NPC.y, BROADCAST_ENGINEER_NPC.z]}
        rotationY={BROADCAST_ENGINEER_NPC.rotY}
        gender={BROADCAST_ENGINEER_NPC.gender}
        hairStyle={BROADCAST_ENGINEER_NPC.hairStyle}
        isSeated={true}
        shirtColor={BROADCAST_ENGINEER_NPC.shirt}
        pantsColor={BROADCAST_ENGINEER_NPC.pants}
        hairColor={BROADCAST_ENGINEER_NPC.hair}
        speechBubbleText={activeNpcChatIdx % 8 === 6 ? `${BROADCAST_ENGINEER_NPC.name}: ${BROADCAST_ENGINEER_NPC.dialogues[activeNpcChatIdx % BROADCAST_ENGINEER_NPC.dialogues.length]}` : null}
        onClick={(e) => { e.stopPropagation(); if (onSelectNpcForChat) onSelectNpcForChat(BROADCAST_ENGINEER_NPC); }}
      />

      <SharedChibiAvatar
        position={[PASTOR_NPC.x, PASTOR_NPC.y, PASTOR_NPC.z]}
        rotationY={PASTOR_NPC.rotY}
        gender={PASTOR_NPC.gender}
        hairStyle={PASTOR_NPC.hairStyle}
        emote={holyLightEvent ? 'bless' : 'wave'}
        shirtColor={PASTOR_NPC.shirt}
        pantsColor={PASTOR_NPC.pants}
        hairColor={PASTOR_NPC.hair}
        speechBubbleText={activeNpcChatIdx % 6 === 0 ? `${PASTOR_NPC.name}: ${PASTOR_NPC.dialogues[((activeNpcChatIdx / 6) | 0) % PASTOR_NPC.dialogues.length]}` : null}
        onClick={(e) => { e.stopPropagation(); if (onSelectNpcForChat) onSelectNpcForChat({ ...PASTOR_NPC, isPastorAction: true }); }}
      />

      <SharedChibiAvatar
        position={[REP_PRAYER_NPC.x, REP_PRAYER_NPC.y, REP_PRAYER_NPC.z]}
        rotationY={REP_PRAYER_NPC.rotY}
        gender={REP_PRAYER_NPC.gender}
        hairStyle={REP_PRAYER_NPC.hairStyle}
        emote="pray"
        shirtColor={REP_PRAYER_NPC.shirt}
        pantsColor={REP_PRAYER_NPC.pants}
        hairColor={REP_PRAYER_NPC.hair}
        speechBubbleText={activeNpcChatIdx % 7 === 3 ? `${REP_PRAYER_NPC.name}: ${REP_PRAYER_NPC.dialogues[activeNpcChatIdx % REP_PRAYER_NPC.dialogues.length]}` : null}
        onClick={(e) => { e.stopPropagation(); if (onSelectNpcForChat) onSelectNpcForChat(REP_PRAYER_NPC); }}
      />

      {PRAISE_TEAM_5_NPCS.map((pt, pIdx) => (
        <group key={pt.id} position={[pt.x, pt.y, pt.z]} rotation={[0, pt.rotY, 0]}>
          <SharedChibiAvatar
            position={[0, 0, 0]}
            rotationY={0}
            gender={pt.gender}
            hairStyle={pt.hairStyle}
            isSkirt={pt.isSkirt}
            emote={pt.hasAcousticGuitar ? null : pIdx % 2 === 1 ? 'praise' : 'wave'}
            shirtColor={pt.shirt}
            pantsColor={pt.pants}
            hairColor={pt.hair}
            speechBubbleText={activeNpcChatIdx % 9 === pIdx + 1 && pIdx < 2 ? `${pt.name}: ${pt.dialogues[activeNpcChatIdx % pt.dialogues.length]}` : null}
            seedOffset={pIdx * 1.3}
            onClick={(e) => { e.stopPropagation(); if (onSelectNpcForChat) onSelectNpcForChat({ ...pt, isPraiseAction: true }); }}
          />
          {pt.hasAcousticGuitar && <LegoAcousticGuitarAccessory />}
        </group>
      ))}

      {BAND_INSTRUMENT_NPCS.map((instNpc, bIdx) => (
        <SharedChibiAvatar
          key={instNpc.id}
          position={[instNpc.x, instNpc.y, instNpc.z]}
          rotationY={instNpc.rotY}
          gender={instNpc.gender}
          hairStyle={instNpc.hairStyle}
          isSeated={true}
          isSkirt={Boolean(instNpc.isSkirt)}
          shirtColor={instNpc.shirt}
          pantsColor={instNpc.pants}
          hairColor={instNpc.hair}
          seedOffset={bIdx * 2.1}
          onClick={(e) => { e.stopPropagation(); if (onSelectNpcForChat) onSelectNpcForChat({ ...instNpc, isPraiseAction: true }); }}
        />
      ))}

      {CONGREGATION_NPCS.map((npc, idx) => (
        <SharedChibiAvatar
          key={npc.id}
          position={[npc.x, 0, npc.z]}
          rotationY={npc.seated ? Math.PI : (npc.rotY || 0)}
          gender={npc.gender}
          hairStyle={npc.hairStyle}
          isSeated={npc.seated}
          isSkirt={Boolean(npc.isSkirt)}
          autoWave={Boolean(npc.autoWave)}
          shirtColor={npc.shirt}
          pantsColor={npc.pants}
          hairColor={npc.hair}
          speechBubbleText={idx === activeNpcChatIdx % CONGREGATION_NPCS.length && npc.dialogues?.length > 0 ? `${npc.name}: ${npc.dialogues[activeNpcChatIdx % npc.dialogues.length]}` : null}
          seedOffset={idx * 1.3}
          onClick={(e) => { e.stopPropagation(); if (onSelectNpcForChat) onSelectNpcForChat(npc); }}
        />
      ))}

      {(remotePeers || []).map((peer) => <RemoteMultiplayerAvatar3F key={peer.clientId} peer={peer} onClickPeer={onSelectRemotePeer} />)}
      {holyLightEvent && <HolyLightBeamEffect3F targetPos={holyLightEvent.targetPos} pastorName={holyLightEvent.pastorName} targetName={holyLightEvent.targetName} />}

      {showRoomSigns && (
        <>
          <Billboard position={[-0.2, 2.52, -5.4]}><mesh onClick={(e) => { e.stopPropagation(); if (onOpenSermonVideo) onOpenSermonVideo(); }}><planeGeometry args={[1.25, 0.54]} /><meshBasicMaterial map={signs.pastor} transparent /></mesh></Billboard>
          <Billboard position={[-0.95, 1.95, -3.6]}><mesh onClick={(e) => { e.stopPropagation(); if (onOpenPraiseVideo) onOpenPraiseVideo(); }}><planeGeometry args={[1.3, 0.54]} /><meshBasicMaterial map={signs.praiseTeam} transparent /></mesh></Billboard>
          <Billboard position={[-4.65, 2.25, -4.65]}><mesh><planeGeometry args={[1.15, 0.48]} /><meshBasicMaterial map={signs.repPrayer} transparent /></mesh></Billboard>
          <Billboard position={[-6.8, 4.45, 4.15]}><mesh><planeGeometry args={[1.25, 0.52]} /><meshBasicMaterial map={signs.broadcast} transparent /></mesh></Billboard>
        </>
      )}

      {ZONES_3F.map((z) => (
        <HologramZoneMarker
          key={z.id}
          zone={z}
          isSelected={activeZoneId === z.id}
          onSelect={(sel) => {
            if (sel.isOfferingBox && onOpenOfferingModal) onOpenOfferingModal();
            else if (sel.isPraiseZone && onOpenPraiseVideo) onOpenPraiseVideo();
            else if (sel.isSermonZone && onOpenSermonVideo) onOpenSermonVideo();
            else if (sel.isSeatZone && sel.seatTarget) onSitOnPew(sel.seatTarget);
            else onSelectZone(sel);
          }}
        />
      ))}
    </group>
  );
}

// =====================================================================
// 9. 플레이어 컨트롤러 & 메인 Sanctuary3F 컴포넌트
// =====================================================================
function PlayerController3F({
  waypoints, clearWaypoints, playerIdxRef, seatedInfo, onStandUpFromKey, playerName, playerOffice, avatarConfig,
  emote, myChatBubble, cameraFollowMode, controlsRef, onPositionUpdate
}) {
  const playerGroupRef = useRef();
  const wpIndexRef = useRef(0);
  const walkingRef = useRef(false);
  const keysRef = useRef({});
  const velRef = useRef({ x: 0, z: 0 });
  const camTargetScratchRef = useRef(new THREE.Vector3());
  const [isWalkingState, setIsWalkingState] = useState(false);

  useEffect(() => { wpIndexRef.current = 0; }, [waypoints]);

  useEffect(() => {
    const down = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      keysRef.current[e.code] = true;
    };
    const up = (e) => { keysRef.current[e.code] = false; };
    const blur = () => { keysRef.current = {}; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  const nameTagTex = useMemo(() => {
    const isPastor = isAuthorizedPastor(playerName, playerOffice);
    return makeCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = isPastor ? 'rgba(88, 28, 135, 0.96)' : 'rgba(30, 33, 40, 0.95)';
      ctx.beginPath(); ctx.roundRect(6, 6, w - 12, h - 12, 48); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = isPastor ? '#FACC15' : 'rgba(56, 189, 248, 0.65)'; ctx.stroke();
      ctx.fillStyle = isPastor ? '#FACC15' : '#38BDF8';
      ctx.beginPath(); ctx.arc(48, h / 2, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 35px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`나 · ${isPastor ? '✝' : ''}${playerName}`, w / 2 + 18, h / 2 + 2);
    }, 460, 96);
  }, [playerName, playerOffice]);

  useEffect(() => () => nameTagTex.dispose(), [nameTagTex]);

  useFrame(({ camera }, delta) => {
    if (!playerGroupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const k = keysRef.current;
    let kx = 0, kz = 0;
    if (k.KeyW || k.ArrowUp) kz -= 1;
    if (k.KeyS || k.ArrowDown) kz += 1;
    if (k.KeyA || k.ArrowLeft) kx -= 1;
    if (k.KeyD || k.ArrowRight) kx += 1;

    if (seatedInfo) {
      if (kx !== 0 || kz !== 0) {
        if (onStandUpFromKey) onStandUpFromKey();
      } else {
        const s = 1 - Math.exp(-14 * dt);
        playerIdxRef.current = [seatedInfo.x, 0, seatedInfo.z];
        playerGroupRef.current.position.x = THREE.MathUtils.lerp(playerGroupRef.current.position.x, seatedInfo.x, s);
        playerGroupRef.current.position.z = THREE.MathUtils.lerp(playerGroupRef.current.position.z, seatedInfo.z, s);
        playerGroupRef.current.rotation.y = dampAngleY(playerGroupRef.current.rotation.y, Math.PI, 12, dt);
        velRef.current.x = 0;
        velRef.current.z = 0;
        if (walkingRef.current) { walkingRef.current = false; setIsWalkingState(false); }
        return;
      }
    }

    const [cx, , cz] = playerIdxRef.current;
    const maxSpeed = 4.8;
    let targetVx = 0, targetVz = 0;

    if (kx !== 0 || kz !== 0) {
      if (clearWaypoints) clearWaypoints();
      const kLen = Math.hypot(kx, kz) || 1;
      targetVx = (kx / kLen) * maxSpeed;
      targetVz = (kz / kLen) * maxSpeed;
    } else if (waypoints && waypoints.length > 0) {
      const currentTarget = waypoints[Math.min(wpIndexRef.current, waypoints.length - 1)];
      if (currentTarget) {
        const dx = currentTarget[0] - cx;
        const dz = currentTarget[1] - cz;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.10) {
          const isFinal = wpIndexRef.current >= waypoints.length - 1;
          const ease = isFinal ? Math.min(1, dist / 0.75) : 1;
          const spd = maxSpeed * Math.max(0.32, ease);
          targetVx = (dx / dist) * spd;
          targetVz = (dz / dist) * spd;
        } else if (wpIndexRef.current < waypoints.length - 1) {
          wpIndexRef.current += 1;
        }
      }
    }

    const blend = 1 - Math.exp(-14.0 * dt);
    velRef.current.x += (targetVx - velRef.current.x) * blend;
    velRef.current.z += (targetVz - velRef.current.z) * blend;
    const speedMag = Math.hypot(velRef.current.x, velRef.current.z);

    if (speedMag > 0.05) {
      const [nx, nz] = resolveCollision3F(cx + velRef.current.x * dt, cz + velRef.current.z * dt);
      const angle = Math.atan2(velRef.current.x, velRef.current.z);
      playerIdxRef.current = [nx, 0, nz];
      playerGroupRef.current.position.set(nx, 0, nz);
      playerGroupRef.current.rotation.y = dampAngleY(playerGroupRef.current.rotation.y, angle, 13.5, dt);
      if (!walkingRef.current) { walkingRef.current = true; setIsWalkingState(true); }
      onPositionUpdate(nx, nz, angle);

      if (cameraFollowMode && controlsRef?.current) {
        camera.position.x += (nx - cx) * 0.88;
        camera.position.z += (nz - cz) * 0.88;
        camTargetScratchRef.current.set(nx, 0.95, nz);
        controlsRef.current.target.lerp(camTargetScratchRef.current, Math.min(1, dt * 7.5));
        controlsRef.current.update();
      }
    } else {
      velRef.current.x = 0;
      velRef.current.z = 0;
      if (walkingRef.current) { walkingRef.current = false; setIsWalkingState(false); }
    }
  });

  return (
    <group ref={playerGroupRef} position={[0.35, 0, 0.52]} rotation={[0, Math.PI, 0]}>
      <SharedChibiAvatar
        position={[0, 0, 0]}
        rotationY={0}
        gender={avatarConfig.gender}
        hairStyle={avatarConfig.hairStyle}
        isSkirt={Boolean(avatarConfig.isSkirt)}
        hasSunglasses={Boolean(avatarConfig.hasSunglasses)}
        santaHat={avatarConfig.hasSantaHat !== false}
        isWalking={isWalkingState}
        isSeated={Boolean(seatedInfo)}
        emote={emote}
        shirtColor={avatarConfig.shirtColor}
        pantsColor={avatarConfig.pantsColor}
        hairColor={avatarConfig.hairColor}
        nameTagTexture={nameTagTex}
        speechBubbleText={myChatBubble ? `${playerName}: ${myChatBubble}` : null}
      />
    </group>
  );
}

function InitialCameraSetup({ controlsRef }) {
  const { camera, size } = useThree();
  const initRef = useRef(false);
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    const isMobile = size.width < 640;
    camera.position.set(0, isMobile ? 12.6 : 10.2, isMobile ? 13.4 : 11.4);
    camera.fov = isMobile ? 42 : 36;
    camera.updateProjectionMatrix();
    if (controlsRef.current) { controlsRef.current.target.set(0, 0.8, -0.8); controlsRef.current.update(); }
  }, [size.width, camera, controlsRef]);
  return null;
}

const DEFAULT_AVATAR_3F = {
  gender: 'male', hairStyle: 'm_classic', isSkirt: false,
  shirtColor: '#F2CD37', pantsColor: '#0055BF', hairColor: '#27272A', hasSunglasses: false
};

export default function Sanctuary3F({ setActiveScreen, onChangeFloor, onExitHome }) {
  const authUser = useAppStore((state) => state.authUser);
  const { ctxStatus, setCtxStatus, canvasKey, recover } = useSafeCanvasStatus();
  const dailyData = useAppStore((state) => state.dailyData);
  const isMobile = useMemo(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false), []);
  const playerName = authUser?.name || localStorage.getItem('login_user_name') || '정신동';
  const playerOffice = authUser?.office || localStorage.getItem('login_user_office') || '성도';
  const canPlayerBless = isAuthorizedPastor(playerName, playerOffice);

  const clientIdRef = useRef(`peer3f_${playerName}_${Math.random().toString(36).slice(2, 8)}`);
  const controlsRef = useRef();
  const minimapRef = useRef(null);
  const playerIdxRef = useRef([0.35, 0, 0.52]);
  const playerRotRef = useRef(Math.PI);
  const channelRef = useRef(null);
  const lastSyncTimeRef = useRef(0);

  const [avatarConfig] = useState(() => {
    try { const saved = localStorage.getItem('gtc_metaverse_avatar_v1'); return saved ? { ...DEFAULT_AVATAR_3F, ...JSON.parse(saved) } : DEFAULT_AVATAR_3F; }
    catch { return DEFAULT_AVATAR_3F; }
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  const [graceHearts, setGraceHearts] = useState(() => Number(localStorage.getItem('gtc_grace_hearts') || 50));
  const [completedQuests, setCompletedQuests] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`gtc_quests_${todayStr}`) || '{}'); } catch { return {}; }
  });
  const [placedProps, setPlacedProps] = useState(() => {
    try { return JSON.parse(localStorage.getItem('gtc_sanctuary_3f_props') || '[]'); } catch { return []; }
  });
  const [isBuilderMode, setIsBuilderMode] = useState(false);
  const [selectedBuildItem, setSelectedBuildItem] = useState(SANCTUARY_BUILD_CATALOG[0]);
  const [showQuestModal, setShowQuestModal] = useState(false);
  const [heartToast, setHeartToast] = useState('');

  const completeQuest3F = useCallback((questId) => {
    setCompletedQuests((prev) => {
      if (prev[questId]) return prev;
      const q = DAILY_QUESTS_3F.find((x) => x.id === questId);
      if (!q) return prev;
      const next = { ...prev, [questId]: true };
      localStorage.setItem(`gtc_quests_${todayStr}`, JSON.stringify(next));
      setGraceHearts((h) => { const nextH = h + q.reward; localStorage.setItem('gtc_grace_hearts', String(nextH)); return nextH; });
      playGraceHeartSound();
      setHeartToast(`❤️ +${q.reward} 은혜 하트! [${q.title}] 완료`);
      setTimeout(() => setHeartToast(''), 2800);
      return next;
    });
  }, [todayStr]);

  const handlePlacePropAt = useCallback((rawX, rawZ) => {
    const gx = Math.round(rawX), gz = Math.round(rawZ);
    if (graceHearts < selectedBuildItem.cost) {
      setHeartToast(`은혜 하트가 부족합니다! (필요: ❤️ ${selectedBuildItem.cost})`);
      setTimeout(() => setHeartToast(''), 2200);
      return;
    }
    const newProp = { id: `prop_${Date.now()}`, type: selectedBuildItem.id, x: gx, z: gz, cost: selectedBuildItem.cost };
    setPlacedProps((prev) => { const next = [...prev, newProp]; localStorage.setItem('gtc_sanctuary_3f_props', JSON.stringify(next)); return next; });
    setGraceHearts((h) => { const nextH = Math.max(0, h - selectedBuildItem.cost); localStorage.setItem('gtc_grace_hearts', String(nextH)); return nextH; });
    playLegoSnapSound();
    completeQuest3F('place_prop');
  }, [graceHearts, selectedBuildItem, completeQuest3F]);

  const handleRemovePlacedProp = useCallback((prop) => {
    setPlacedProps((prev) => { const next = prev.filter((p) => p.id !== prop.id); localStorage.setItem('gtc_sanctuary_3f_props', JSON.stringify(next)); return next; });
    setGraceHearts((h) => { const nextH = h + (prop.cost || 5); localStorage.setItem('gtc_grace_hearts', String(nextH)); return nextH; });
    playLegoSnapSound();
  }, []);

  const initialSermon = useMemo(() => getSyncedSermonVideo(dailyData), [dailyData]);
  const initialPraise = useMemo(() => getSyncedPraiseVideo(dailyData), [dailyData]);

  const [waypoints, setWaypoints] = useState([[0.35, 0.52]]);
  const [seatedInfo, setSeatedInfo] = useState({ x: 0.35, z: 0.52, rowLabel: '중앙 새가족 환영석 (3열)' });
  const [activeZone, setActiveZone] = useState(ZONES_3F[4]);
  const [modalZone, setModalZone] = useState(null);
  const [emote, setEmote] = useState(null);
  const [myChatBubble, setMyChatBubble] = useState('');
  const [quickChatInput, setQuickChatInput] = useState('');
  const [isBottomBarExpanded, setIsBottomBarExpanded] = useState(false);

  const [cameraFollowMode, setCameraFollowMode] = useState(true);
  const [remotePeers, setRemotePeers] = useState([]);
  const [selectedRemotePeer, setSelectedRemotePeer] = useState(null);
  const [holyLightEvent, setHolyLightEvent] = useState(null);
  const [selectedChatNpc, setSelectedChatNpc] = useState(null);
  const [chatReplyText, setChatReplyText] = useState('');

  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState(false);
  const [showRoomSigns, setShowRoomSigns] = useState(false);
  const [isCrossDoorForcedOpen, setIsCrossDoorForcedOpen] = useState(false);

  const [mediaMode, setMediaMode] = useState('sermon');
  const [sermonVideo, setSermonVideo] = useState(initialSermon);
  const [praiseVideo, setPraiseVideo] = useState(initialPraise);
  const [isScreenPlaying, setIsScreenPlaying] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [editUrlInput, setEditUrlInput] = useState('');
  const [editTitleInput, setEditTitleInput] = useState('');

  const [showBannerEditModal, setShowBannerEditModal] = useState(false);
  const [bannerConfig, setBannerConfig] = useState(() => {
    try { const saved = localStorage.getItem('church_3f_banner_config'); return saved ? JSON.parse(saved) : { leftText: '온 땅의\n구주\n예수 그리스도', rightText: '말씀과 기도로\n거룩하여지는\n좋은나무교회', leftImgUrl: '', rightImgUrl: '' }; }
    catch { return { leftText: '온 땅의\n구주\n예수 그리스도', rightText: '말씀과 기도로\n거룩하여지는\n좋은나무교회', leftImgUrl: '', rightImgUrl: '' }; }
  });

  const handleSaveBannerConfig = (nextCfg) => { setBannerConfig(nextCfg); try { localStorage.setItem('church_3f_banner_config', JSON.stringify(nextCfg)); } catch (_) {} };
  const handleBannerImageFileUpload = (side, e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => handleSaveBannerConfig({ ...bannerConfig, [side === 'left' ? 'leftImgUrl' : 'rightImgUrl']: ev.target.result });
    reader.readAsDataURL(file); e.target.value = '';
  };

  const [showOfferingModal, setShowOfferingModal] = useState(false);
  const [offeringType, setOfferingType] = useState('감사제목');
  const [thanksNote, setThanksNote] = useState('');
  const [prayerNote, setPrayerNote] = useState('');
  const [offeringHistory, setOfferingHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('church_3f_offering_prayers');
      return saved ? JSON.parse(saved) : [
        { id: 1, writer: '김장로', type: '감사·기도', thanks: '한 주간 가족 모두 건강하게 지켜주심에 감사합니다.', prayer: '다음세대와 교회의 부흥을 위해 기도합니다.', date: '오늘' },
        { id: 2, writer: '최권사', type: '감사제목', thanks: '범사에 감사하며 기쁨으로 예배드립니다.', prayer: '자녀들의 믿음 성장을 위해 기도합니다.', date: '오늘' }
      ];
    } catch { return []; }
  });

  const [activeNpcChatIdx, setActiveNpcChatIdx] = useState(0);
  useEffect(() => { const timer = setInterval(() => setActiveNpcChatIdx((prev) => prev + 1), 4500); return () => clearInterval(timer); }, []);

  const broadcastMyState3F = useCallback((override = {}) => {
    if (!channelRef.current) return;
    const [px, , pz] = playerIdxRef.current;
    channelRef.current.track({
      clientId: clientIdRef.current, name: playerName, office: playerOffice,
      x: Number(px.toFixed(2)), z: Number(pz.toFixed(2)), rotY: Number((playerRotRef.current || Math.PI).toFixed(2)),
      seated: Boolean(seatedInfo), emote: override.emote !== undefined ? override.emote : emote,
      chatMsg: override.chatMsg !== undefined ? override.chatMsg : myChatBubble, avatar: avatarConfig, ts: Date.now()
    }).catch(() => {});
  }, [playerName, playerOffice, seatedInfo, emote, myChatBubble, avatarConfig]);

  useEffect(() => {
    if (!supabase) return;
    const channel = supabase.channel('metaverse_sanctuary_3f', { config: { presence: { key: clientIdRef.current } } });
    channelRef.current = channel;
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const peers = [];
        Object.keys(state).forEach((key) => { if (key !== clientIdRef.current && state[key]?.length) peers.push(state[key][state[key].length - 1]); });
        setRemotePeers(peers);
      })
      .on('broadcast', { event: 'holy_blessing_3f' }, ({ payload }) => {
        if (!payload) return;
        playHolyBlessingSound();
        setHolyLightEvent(payload);
        setTimeout(() => setHolyLightEvent(null), 7000);
      })
      .subscribe((status) => { if (status === 'SUBSCRIBED') broadcastMyState3F(); });
    return () => { supabase.removeChannel(channel); channelRef.current = null; };
  }, [broadcastMyState3F]);

  const triggerSocialAction = useCallback((emoteType, chatText = '') => {
    setEmote(emoteType);
    if (chatText) setMyChatBubble(chatText);
    broadcastMyState3F({ emote: emoteType, chatMsg: chatText });
    setTimeout(() => { setEmote(null); broadcastMyState3F({ emote: null, chatMsg: chatText }); }, 3800);
    if (chatText) setTimeout(() => { setMyChatBubble(''); broadcastMyState3F({ emote: null, chatMsg: '' }); }, 5500);
  }, [broadcastMyState3F]);

  const triggerHolyBenediction3F = useCallback((pastorDisplayName, targetDisplayName, targetCoords) => {
    const eventPayload = { pastorName: pastorDisplayName, targetName: targetDisplayName, targetPos: targetCoords || [playerIdxRef.current[0], 0, playerIdxRef.current[2]], ts: Date.now() };
    playHolyBlessingSound();
    setHolyLightEvent(eventPayload);
    triggerSocialAction('pray', `아멘! ${pastorDisplayName}의 축도를 감사히 받습니다`);
    completeQuest3F('receive_blessing');
    channelRef.current?.send({ type: 'broadcast', event: 'holy_blessing_3f', payload: eventPayload }).catch(() => {});
    setTimeout(() => setHolyLightEvent(null), 7000);
  }, [triggerSocialAction, completeQuest3F]);

  const handleOpenSermonVideo = useCallback(() => { setMediaMode('sermon'); setIsScreenPlaying(true); }, []);
  const handleOpenPraiseVideo = useCallback(() => { setMediaMode('praise'); setIsScreenPlaying(true); completeQuest3F('watch_praise'); }, [completeQuest3F]);

  const handleSitOnPew = useCallback((seatData) => {
    setSeatedInfo(seatData); setWaypoints([[seatData.x, seatData.z]]);
    completeQuest3F('sit_worship');
    setTimeout(() => broadcastMyState3F(), 100);
  }, [broadcastMyState3F, completeQuest3F]);

  const handleStandUp = useCallback(() => {
    const curX = seatedInfo ? seatedInfo.x : 0.35, curZ = seatedInfo ? seatedInfo.z : 0.52;
    setSeatedInfo(null);
    setWaypoints([[curX < 0 ? AISLE_X_LEFT : AISLE_X_RIGHT, curZ - 0.35]]);
    setTimeout(() => broadcastMyState3F(), 100);
  }, [seatedInfo, broadcastMyState3F]);

  const handleWalkToPoint = useCallback((targetX, targetZ) => {
    const [sx, , sz] = playerIdxRef.current;
    const startX = seatedInfo ? (seatedInfo.x < 0 ? AISLE_X_LEFT : AISLE_X_RIGHT) : sx;
    const startZ = seatedInfo ? seatedInfo.z - 0.35 : sz;
    if (seatedInfo) setSeatedInfo(null);
    setWaypoints(computeSmartPath3F(startX, startZ, targetX, targetZ));
  }, [seatedInfo]);

  const handleSelectNpcForChat = useCallback((npc) => {
    setChatReplyText((npc.dialogues && npc.dialogues[0]) || '할렐루야 성도님! 오늘 레고 대예배당에서 함께 예배드리게 되어 참 기쁩니다.');
    setSelectedChatNpc(npc);
    triggerSocialAction('wave');
    if (npc.isPraiseAction) completeQuest3F('watch_praise');
  }, [triggerSocialAction, completeQuest3F]);

  const handleSubmitOfferingEnvelope = () => {
    if (!thanksNote.trim() && !prayerNote.trim()) return alert('감사제목 또는 기도제목을 한 줄 이상 적어주세요.');
    const newEntry = { id: Date.now(), writer: playerName, type: offeringType, thanks: thanksNote.trim() || '주님의 은혜에 감사드립니다.', prayer: prayerNote.trim() || '주님의 뜻이 이루어지길 기도합니다.', date: todayStr };
    const nextList = [newEntry, ...offeringHistory].slice(0, 30);
    setOfferingHistory(nextList);
    try {
      localStorage.setItem('church_3f_offering_prayers', JSON.stringify(nextList));
      const rawDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
      const todayData = rawDaily[todayStr] || {};
      rawDaily[todayStr] = { ...todayData, thanksNote: (todayData.thanksNote ? todayData.thanksNote + '\n' : '') + `[3F감사함] ${newEntry.thanks}`, prayerNote: (todayData.prayerNote ? todayData.prayerNote + '\n' : '') + `[3F기도함] ${newEntry.prayer}` };
      localStorage.setItem('qt_daily', JSON.stringify(rawDaily));
      window.dispatchEvent(new Event('storage'));
    } catch (_) {}
    setThanksNote(''); setPrayerNote('');
    triggerSocialAction('pray', '하나님께 감사와 기도의 제목을 올려드렸습니다');
    completeQuest3F('submit_offering');
    setShowOfferingModal(false);
  };

  useEffect(() => {
    if (!isMenuDrawerOpen) return;
    const mini = minimapRef.current; if (!mini) return;
    const ctx = mini.getContext('2d'); const w = mini.width, h = mini.height;
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#1E2026'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#D4924F'; ctx.fillRect(10, 6, w - 20, 18);
    ctx.fillStyle = '#EAB308'; ctx.fillRect(12, 28, 24, 34); ctx.fillRect(76, 28, 24, 34);
    ctx.fillStyle = '#10B981'; ctx.fillRect(42, 28, 30, 34);
    const [cx, , cz] = playerIdxRef.current;
    ctx.beginPath(); ctx.arc(((cx + 8.0) / 16.0) * w, ((cz + 6.5) / 17.5) * h, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15'; ctx.fill();
  }, [waypoints, seatedInfo, isMenuDrawerOpen, remotePeers]);

  const handleOpenLinkEditModal = () => {
    const activeMedia = mediaMode === 'praise' ? praiseVideo : sermonVideo;
    setEditTitleInput(activeMedia.title); setEditUrlInput(activeMedia.url); setShowVideoModal(true);
  };

  const handleSaveYoutubeLink = () => {
    const vid = parseYoutubeId(editUrlInput);
    if (!vid) return alert('올바른 유튜브 영상 주소(URL)를 입력해 주세요.');
    if (mediaMode === 'praise') {
      const nextPraise = { url: editUrlInput.trim(), id: vid, title: editTitleInput.trim() || '좋은나무 찬양단 경배와 찬양' };
      setPraiseVideo(nextPraise); localStorage.setItem('praise_active_video_url', nextPraise.url);
    } else {
      const nextSermon = { url: editUrlInput.trim(), id: vid, title: editTitleInput.trim() || '주일 대예배 설교 말씀' };
      setSermonVideo(nextSermon); localStorage.setItem('sermon_active_video_url', nextSermon.url);
    }
    setIsScreenPlaying(true); setShowVideoModal(false);
  };

  const handlePositionUpdate = useCallback((px, pz, rotAngle) => {
    playerRotRef.current = rotAngle;
    const found = ZONES_3F.find((z) => Math.hypot(px - z.pos[0], pz - z.pos[2]) < 1.35) || null;
    setActiveZone((prev) => (prev?.id === found?.id ? prev : found));
    const now = Date.now();
    if (now - lastSyncTimeRef.current > 200) { lastSyncTimeRef.current = now; broadcastMyState3F(); }
  }, [broadcastMyState3F]);

  const activeMedia = mediaMode === 'praise' ? praiseVideo : sermonVideo;
  const completedCount = Object.values(completedQuests).filter(Boolean).length;
  const darkPillStyle = { backgroundColor: 'rgba(24, 24, 27, 0.90)', color: '#FFFFFF', borderColor: 'rgba(255, 255, 255, 0.16)' };

  return (
    <div translate="no" style={{ backgroundColor: '#E9EDF2' }} className="notranslate w-full h-full relative overflow-hidden select-none font-sans">
      {heartToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-amber-500 text-stone-950 text-xs font-black shadow-xl animate-bounce pointer-events-none whitespace-nowrap">
          {heartToast}
        </div>
      )}

      {/* 1. 슬림 상단 HUD (줄바꿈 방지) */}
      <header className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto min-w-0">
          <button type="button" onClick={onExitHome} style={darkPillStyle} className="h-8 px-2.5 rounded-xl backdrop-blur-md border shadow-lg text-[12px] font-black cursor-pointer shrink-0 whitespace-nowrap">◀ 3F LEGO 본당</button>
          <button type="button" onClick={() => setShowQuestModal(true)} className="h-8 px-2.5 rounded-xl bg-amber-400 text-stone-950 shadow-lg text-[11px] font-black flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap">
            <span>❤️ {graceHearts}</span>
            <span className="text-[10px] bg-black/15 px-1.5 py-0.5 rounded-md">{completedCount}/{DAILY_QUESTS_3F.length}</span>
          </button>
        </div>
        <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
          <button type="button" onClick={() => setIsBuilderMode((v) => !v)} className={`h-8 px-2.5 rounded-xl shadow-lg text-[11px] font-black cursor-pointer whitespace-nowrap ${isBuilderMode ? 'bg-emerald-500 text-stone-950 ring-2 ring-emerald-300' : 'bg-[#18181B]/90 text-white border border-white/15'}`}>
            {isBuilderMode ? '꾸미기 ON' : '꾸미기'}
          </button>
          <button type="button" onClick={() => setIsMenuDrawerOpen((p) => !p)} style={darkPillStyle} className="h-8 px-2.5 rounded-xl border shadow-lg text-[11px] font-black cursor-pointer whitespace-nowrap">
            {isMenuDrawerOpen ? '닫기' : '메뉴'}
          </button>
        </div>
      </header>

      {isBuilderMode && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-20 w-[94vw] max-w-[520px] p-2 rounded-2xl bg-[#18181B]/94 backdrop-blur-md border border-emerald-400/50 text-white shadow-2xl space-y-1.5">
          <div className="flex items-center justify-between px-1 text-[11px]">
            <span className="font-bold text-emerald-300">바닥 터치: 레고 소품 배치 · 소품 터치: 철거(하트 환불)</span>
            <button type="button" onClick={() => setIsBuilderMode(false)} className="text-slate-400 font-bold cursor-pointer">완료</button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
            {SANCTUARY_BUILD_CATALOG.map((item) => (
              <button key={item.id} type="button" onClick={() => setSelectedBuildItem(item)} className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer border shrink-0 ${selectedBuildItem.id === item.id ? 'bg-emerald-500 border-emerald-300 text-stone-950 font-black' : 'bg-white/10 border-white/10 text-slate-200'}`}>
                {item.icon} {item.label} (❤️{item.cost})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. 통합 메뉴 드로어 */}
      {isMenuDrawerOpen && (
        <div onClick={() => setIsMenuDrawerOpen(false)} className="fixed inset-0 z-30 bg-black/30 backdrop-blur-[1px] flex justify-end pt-12 pr-2.5">
          <div onClick={(e) => e.stopPropagation()} style={darkPillStyle} className="w-[260px] max-h-[78vh] backdrop-blur-xl rounded-2xl border shadow-2xl p-3 space-y-2.5 overflow-y-auto hide-scrollbar">
            <div className="flex justify-center"><canvas ref={minimapRef} width={114} height={94} className="rounded-xl border border-white/10" /></div>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => setCameraFollowMode((v) => !v)} className={`py-2 px-2 rounded-xl text-[11px] font-black cursor-pointer ${cameraFollowMode ? 'bg-emerald-500 text-stone-950' : 'bg-white/10 text-white'}`}>{cameraFollowMode ? '추적뷰 ON' : '자유 시점'}</button>
              <button type="button" onClick={() => setShowRoomSigns((prev) => !prev)} className={`py-2 px-2 rounded-xl text-[11px] font-black cursor-pointer ${showRoomSigns ? 'bg-[#2563EB] text-white' : 'bg-white/10 text-white'}`}>{showRoomSigns ? '간판 켜짐' : '간판 숨김'}</button>
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); handleOpenSermonVideo(); }} className="py-2 px-2 rounded-xl bg-blue-500/20 text-sky-200 text-[11px] font-bold cursor-pointer">예배 설교영상</button>
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); handleOpenPraiseVideo(); }} className="py-2 px-2 rounded-xl bg-pink-500/20 text-pink-200 text-[11px] font-bold cursor-pointer">찬양팀 영상</button>
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); setShowOfferingModal(true); }} className="py-2 px-2 rounded-xl bg-amber-500/20 text-amber-200 text-[11px] font-bold cursor-pointer">감사/기도함</button>
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); setShowBannerEditModal(true); }} className="py-2 px-2 rounded-xl bg-white/10 text-white text-[11px] font-bold cursor-pointer">배너 수정</button>
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); triggerHolyBenediction3F(canPlayerBless ? `${playerName} 목사님` : '이성현·방희곤·최수경 목사님', playerName, playerIdxRef.current); }} className="py-2 px-2 rounded-xl bg-amber-500 text-stone-950 text-[11px] font-black cursor-pointer">축도 받기</button>
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); if (setActiveScreen) setActiveScreen('sermon'); }} className="py-2 px-2 rounded-xl bg-white/10 text-sky-300 text-[11px] font-bold cursor-pointer">예배노트</button>
            </div>
            <div className="pt-2 border-t border-white/10 space-y-1">
              <span className="text-[10.5px] font-bold text-slate-400 px-1 block">본당 8대 구역 이동 (접속 {remotePeers.length + 1}명)</span>
              {ZONES_3F.map((z) => (
                <button key={z.id} type="button" onClick={() => {
                  if (z.isOfferingBox) { handleWalkToPoint(z.pos[0], z.pos[2]); setShowOfferingModal(true); }
                  else if (z.isPraiseZone) handleOpenPraiseVideo();
                  else if (z.isSermonZone) handleOpenSermonVideo();
                  else if (z.isSeatZone && z.seatTarget) handleSitOnPew(z.seatTarget);
                  else if (z.isCrossDoor) { setIsCrossDoorForcedOpen(true); handleWalkToPoint(0.0, 8.6); }
                  else { handleWalkToPoint(z.pos[0], z.pos[2]); setActiveZone(z); setModalZone(z); }
                  setIsMenuDrawerOpen(false);
                }} className="w-full px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-emerald-600/40 text-left text-[11px] font-bold text-white truncate cursor-pointer">
                  {z.badge}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. 유튜브 플레이어 */}
      {isScreenPlaying && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-[460px] bg-[#0F172A] border border-white/15 rounded-2xl overflow-hidden shadow-2xl text-white">
          <div className="px-3 py-2 bg-[#1E293B] border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <button type="button" onClick={() => setMediaMode('sermon')} className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${mediaMode === 'sermon' ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-white/75'}`}>설교</button>
              <button type="button" onClick={() => setMediaMode('praise')} className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${mediaMode === 'praise' ? 'bg-pink-500 text-white' : 'bg-white/10 text-white/75'}`}>찬양</button>
              <span className="text-[12px] font-bold truncate ml-1">{activeMedia.title}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={handleOpenLinkEditModal} className="text-[11px] font-bold text-amber-300 cursor-pointer">링크변경</button>
              <button type="button" onClick={() => setIsScreenPlaying(false)} className="text-xs font-bold px-1 cursor-pointer">✕</button>
            </div>
          </div>
          <div className="w-full aspect-video bg-black">
            <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${activeMedia.id}?autoplay=1&rel=0&playsinline=1`} title="Sanctuary Live" frameBorder="0" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        </div>
      )}

      {/* 4. 하단 접이식 미니 바 */}
      <div className="absolute bottom-2.5 left-2.5 z-20 flex flex-col gap-1.5 max-w-[calc(100vw-20px)] sm:max-w-[440px]">
        {isBottomBarExpanded ? (
          <div style={darkPillStyle} className="p-2 rounded-2xl backdrop-blur-md border shadow-2xl space-y-1.5">
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
              {[
                { label: '인사', emote: 'wave', msg: '할렐루야! 성도님 반갑습니다' },
                { label: '기도하기', emote: 'pray', msg: '주님, 오늘 예배 가운데 임재하여 주옵소서' },
                { label: '워십댄스', emote: 'dance', msg: '기쁨으로 주님을 찬양합니다! 할렐루야' },
                { label: '아멘·만세', emote: 'praise', msg: '아멘! 주님께 영광 돌립니다' }
              ].map((act, idx) => (
                <button key={idx} type="button" onClick={() => triggerSocialAction(act.emote, act.msg)} className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-amber-500/30 text-[11px] font-bold text-white whitespace-nowrap cursor-pointer">{act.label}</button>
              ))}
              {seatedInfo && <button type="button" onClick={handleStandUp} className="px-2.5 py-1 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black whitespace-nowrap cursor-pointer">일어나기</button>}
              <button type="button" onClick={() => setIsBottomBarExpanded(false)} className="ml-auto px-2 py-1 rounded-full bg-white/10 text-slate-300 text-[11px] font-bold cursor-pointer shrink-0">접기</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); if (!quickChatInput.trim()) return; triggerSocialAction('wave', quickChatInput.trim()); setQuickChatInput(''); }} className="flex items-center gap-1.5">
              <input type="text" value={quickChatInput} onChange={(e) => setQuickChatInput(e.target.value)} placeholder="본당 아멘·인사 말풍선 입력..." className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white/10 text-[12px] text-white outline-none placeholder:text-zinc-400" />
              <button type="submit" className="px-3 py-1.5 rounded-xl bg-amber-400 text-stone-950 text-[11.5px] font-black cursor-pointer shrink-0">전송</button>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setIsBottomBarExpanded(true)} style={darkPillStyle} className="h-9 px-3 rounded-full backdrop-blur-md border shadow-xl text-[11.5px] font-black cursor-pointer whitespace-nowrap">채팅 · 리액션</button>
            {seatedInfo && <button type="button" onClick={handleStandUp} className="h-9 px-3 rounded-full bg-amber-400 text-stone-950 shadow-xl text-[11.5px] font-black cursor-pointer whitespace-nowrap">일어나기</button>}
          </div>
        )}
      </div>

      {/* 5. 스튜디오 HDRI 유광 반사 + 선명 2x DPR 3D 캔버스 */}
      <WebGLRecoveryOverlay status={ctxStatus} onReload={recover} />
      <Canvas
        key={canvasKey}
        shadows="percentage"
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.10 }}
      >
        <SafeWebGLContextGuard onContextStatus={setCtxStatus} />
        <color attach="background" args={['#E9EDF2']} />
        <PerspectiveCamera makeDefault position={[0, 10.2, 11.4]} fov={36} near={0.1} far={220} />
        <InitialCameraSetup controlsRef={controlsRef} />

        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.4} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[24, 24, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.7} position={[-12, 6, 10]} rotation={[0, Math.PI / 4, 0]} scale={[14, 10, 1]} color="#FFF7E6" />
          <Lightformer form="rect" intensity={1.3} position={[12, 5, -8]} rotation={[0, -Math.PI / 3, 0]} scale={[14, 10, 1]} color="#E0F2FE" />
        </Environment>

        <ambientLight intensity={0.74} color="#FFFFFF" />
        <hemisphereLight args={['#FFFDF7', '#CBD5E1', 0.65]} />
        <directionalLight position={[-6, 15, 11]} intensity={1.55} color="#FFF8EB" castShadow shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0005} />
        <pointLight position={[-0.2, 4.4, -3.5]} intensity={1.6} distance={18} color="#FEF3C7" />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 1.0]} onClick={(e) => { e.stopPropagation(); if (isBuilderMode) handlePlacePropAt(e.point.x, e.point.z); else handleWalkToPoint(e.point.x, e.point.z); }}>
          <planeGeometry args={[18.5, 22.0]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>

        <SanctuaryMasterpieceDiorama
          activeZoneId={activeZone?.id}
          onSelectZone={(z) => { if (z.isCrossDoor) { setIsCrossDoorForcedOpen((prev) => !prev); handleWalkToPoint(0.0, 8.6); } else { if (z.pos) handleWalkToPoint(z.pos[0], z.pos[2]); setModalZone(z); } }}
          seatedInfo={seatedInfo}
          onSitOnPew={handleSitOnPew}
          onOpenSermonVideo={handleOpenSermonVideo}
          onOpenPraiseVideo={handleOpenPraiseVideo}
          onOpenOfferingModal={() => setShowOfferingModal(true)}
          onOpenBannerEditModal={() => setShowBannerEditModal(true)}
          onSelectNpcForChat={handleSelectNpcForChat}
          bannerConfig={bannerConfig}
          sermonTitle={sermonVideo.title}
          activeNpcChatIdx={activeNpcChatIdx}
          showRoomSigns={showRoomSigns}
          playerIdxRef={playerIdxRef}
          isCrossDoorForcedOpen={isCrossDoorForcedOpen}
          isElevatorModalOpen={Boolean(modalZone?.isElevator)}
          remotePeers={remotePeers}
          onSelectRemotePeer={(peer) => setSelectedRemotePeer(peer)}
          holyLightEvent={holyLightEvent}
          completedQuests={completedQuests}
          placedProps={placedProps}
          isBuilderMode={isBuilderMode}
          onRemovePlacedProp={handleRemovePlacedProp}
        />

        <PlayerController3F
          waypoints={waypoints}
          clearWaypoints={() => setWaypoints([])}
          onStandUpFromKey={handleStandUp}
          playerIdxRef={playerIdxRef}
          seatedInfo={seatedInfo}
          playerName={playerName}
          playerOffice={playerOffice}
          avatarConfig={avatarConfig}
          emote={emote}
          myChatBubble={myChatBubble}
          cameraFollowMode={cameraFollowMode}
          controlsRef={controlsRef}
          onPositionUpdate={handlePositionUpdate}
        />

        {!isMobile && <ContactShadows frames={1} resolution={256} position={[0, -0.39, 0]} opacity={0.34} scale={28} blur={1.8} far={4} />}
        <OrbitControls ref={controlsRef} enableRotate={true} enablePan={true} enableZoom={true} screenSpacePanning={true} enableDamping={true} dampingFactor={0.07} minDistance={2.5} maxDistance={34} maxPolarAngle={Math.PI / 2.02} />
      </Canvas>

      {/* 6~12. 모든 모달 */}
      {showQuestModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowQuestModal(false)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-amber-500/40 rounded-3xl p-5 shadow-2xl space-y-3 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div><span className="text-[11px] font-black text-amber-400 block">좋은나무교회 3F LEGO 본당 일일 퀘스트</span><h3 className="text-base font-black">보유 은혜 하트: ❤️ {graceHearts}</h3></div>
              <button type="button" onClick={() => setShowQuestModal(false)} className="text-xs font-bold text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <div className="space-y-2">
              {DAILY_QUESTS_3F.map((q) => {
                const done = Boolean(completedQuests[q.id]);
                return (
                  <div key={q.id} className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${done ? 'bg-emerald-950/50 border-emerald-500/40' : 'bg-white/5 border-white/10'}`}>
                    <div><span className={`text-xs font-bold block ${done ? 'text-emerald-300 line-through' : 'text-white'}`}>{q.title}</span><span className="text-[11px] text-zinc-400">{q.desc}</span></div>
                    <span className={`px-2.5 py-1 rounded-xl text-[11px] font-black shrink-0 ${done ? 'bg-emerald-500 text-stone-950' : 'bg-amber-500/20 text-amber-300'}`}>{done ? '완료 ✓' : `❤️ +${q.reward}`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {selectedRemotePeer && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setSelectedRemotePeer(null)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-sm border border-amber-500/40 rounded-3xl p-5 shadow-2xl space-y-3.5 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div><span className="text-[11px] font-bold text-emerald-400 block">본당 예배 동석 성도</span><h3 className="text-base font-black">{selectedRemotePeer.name} ({selectedRemotePeer.office || '성도'})</h3></div>
              <button type="button" onClick={() => setSelectedRemotePeer(null)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { triggerSocialAction('wave', `${selectedRemotePeer.name}님 반갑습니다!`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-white/10 text-xs font-bold cursor-pointer">인사 나누기</button>
              <button type="button" onClick={() => { triggerSocialAction('pray', `${selectedRemotePeer.name}님을 위해 함께 기도합니다`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-white/10 text-xs font-bold cursor-pointer">함께 기도하기</button>
            </div>
            {canPlayerBless && (
              <button type="button" onClick={() => { triggerHolyBenediction3F(`${playerName} 목사님`, selectedRemotePeer.name, [selectedRemotePeer.x || 0.35, 0, selectedRemotePeer.z || 0.52]); setSelectedRemotePeer(null); }} className="w-full py-3 rounded-2xl bg-amber-500 text-stone-950 font-black text-xs cursor-pointer">[{selectedRemotePeer.name}] 성도에게 축도 내리기</button>
            )}
          </div>
        </div>
      )}

      {selectedChatNpc && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-3 sm:p-4" onClick={() => setSelectedChatNpc(null)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-amber-500/40 rounded-3xl p-5 shadow-2xl space-y-3.5 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div><span className="text-[11px] font-bold text-amber-300 block">{selectedChatNpc.role || '좋은나무교회 성도'}</span><h3 className="text-sm sm:text-base font-black">{selectedChatNpc.name}</h3></div>
              <button type="button" onClick={() => setSelectedChatNpc(null)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[13px] leading-relaxed font-medium text-amber-100">"{chatReplyText}"</div>
            {selectedChatNpc.canBless && (
              <button type="button" onClick={() => { const pName = selectedChatNpc.name; setSelectedChatNpc(null); triggerHolyBenediction3F(pName, playerName, playerIdxRef.current); }} className="w-full py-3 rounded-2xl bg-amber-500 text-stone-950 font-black text-xs cursor-pointer">[{selectedChatNpc.name}]께 거룩한 축도 받기</button>
            )}
            <div className="pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
              {selectedChatNpc.seated && <button type="button" onClick={() => { handleSitOnPew({ x: selectedChatNpc.x + (selectedChatNpc.x < 0 ? 0.55 : -0.55), z: selectedChatNpc.z, rowLabel: `${selectedChatNpc.name} 옆자리` }); setSelectedChatNpc(null); }} className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 text-stone-950 font-black text-xs cursor-pointer">옆자리에 앉기</button>}
              <button type="button" onClick={() => { setSelectedChatNpc(null); setIsCrossDoorForcedOpen(true); handleWalkToPoint(0.0, 9.25); setModalZone(ZONES_3F[7]); }} className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500 text-stone-950 font-black text-xs cursor-pointer">엘리베이터 탑승</button>
              <button type="button" onClick={() => { setSelectedChatNpc(null); if (setActiveScreen) setActiveScreen('sermon'); }} className="py-2.5 px-3 rounded-xl bg-white/10 text-sky-300 font-bold text-xs cursor-pointer">예배노트</button>
            </div>
          </div>
        </div>
      )}

      {showBannerEditModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowBannerEditModal(false)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-white/15 rounded-3xl p-5 shadow-2xl space-y-4 text-left max-h-[88vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3"><span className="text-sm font-black">강대상 좌·우 표어 배너 수정</span><button type="button" onClick={() => setShowBannerEditModal(false)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button></div>
            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <div className="flex items-center justify-between"><span className="text-xs font-bold text-emerald-400">1. 좌측 스탠드 배너</span><label className="px-2.5 py-1 rounded-lg bg-emerald-500 text-stone-950 text-[11px] font-black cursor-pointer">이미지 업로드<input type="file" accept="image/*" onChange={(e) => handleBannerImageFileUpload('left', e)} className="hidden" /></label></div>
              <textarea rows={3} value={bannerConfig.leftText} onChange={(e) => handleSaveBannerConfig({ ...bannerConfig, leftText: e.target.value })} className="w-full p-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white outline-none resize-none" />
            </div>
            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <div className="flex items-center justify-between"><span className="text-xs font-bold text-sky-400">2. 우측 스탠드 배너</span><label className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-[11px] font-black cursor-pointer">이미지 업로드<input type="file" accept="image/*" onChange={(e) => handleBannerImageFileUpload('right', e)} className="hidden" /></label></div>
              <textarea rows={3} value={bannerConfig.rightText} onChange={(e) => handleSaveBannerConfig({ ...bannerConfig, rightText: e.target.value })} className="w-full p-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white outline-none resize-none" />
            </div>
            <button type="button" onClick={() => setShowBannerEditModal(false)} className="w-full py-2.5 rounded-xl bg-[#2563EB] text-white font-black text-xs cursor-pointer">강단 배너에 즉시 반영 완료</button>
          </div>
        </div>
      )}

      {showOfferingModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowOfferingModal(false)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-amber-500/40 rounded-3xl p-5 shadow-2xl space-y-4 text-left max-h-[88vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3"><span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black text-xs">감사/기도함 (❤️ +25)</span><button type="button" onClick={() => setShowOfferingModal(false)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button></div>
            <div className="grid grid-cols-4 gap-1.5">
              {['감사제목', '중보기도', '가정·자녀', '선교·비전'].map((tName) => (
                <button key={tName} type="button" onClick={() => setOfferingType(tName)} className={`py-2 rounded-xl text-[11px] font-bold cursor-pointer ${offeringType === tName ? 'bg-[#2563EB] text-white' : 'bg-white/10 text-zinc-300'}`}>{tName}</button>
              ))}
            </div>
            <textarea rows={2} value={thanksNote} onChange={(e) => setThanksNote(e.target.value)} placeholder="하나님께 올려드리는 감사제목" className="w-full p-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white outline-none resize-none" />
            <textarea rows={2} value={prayerNote} onChange={(e) => setPrayerNote(e.target.value)} placeholder="간절한 기도제목" className="w-full p-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white outline-none resize-none" />
            <button type="button" onClick={handleSubmitOfferingEnvelope} className="w-full py-3 rounded-2xl bg-[#2563EB] text-white font-black text-xs cursor-pointer">감사/기도함에 등록하기</button>
            <div className="pt-2 border-t border-white/10 space-y-1.5 max-h-36 overflow-y-auto">
              {offeringHistory.map((item) => (
                <div key={item.id} className="p-2.5 rounded-xl bg-white/5 text-[11px] space-y-0.5">
                  <div className="flex justify-between font-bold"><span>[{item.type}] {item.writer}</span><span className="text-[10px] text-zinc-400">{item.date}</span></div>
                  <p className="text-zinc-300"><b>감사:</b> {item.thanks}</p>
                  <p className="text-sky-300"><b>기도:</b> {item.prayer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showVideoModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowVideoModal(false)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-white/15 rounded-3xl p-5 shadow-2xl space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3"><span className="text-sm font-black">{mediaMode === 'praise' ? '찬양팀 유튜브 링크 설정' : '담임목사님 설교 유튜브 링크 설정'}</span><button type="button" onClick={() => setShowVideoModal(false)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button></div>
            <input type="text" value={editTitleInput} onChange={(e) => setEditTitleInput(e.target.value)} placeholder="영상 제목" className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white outline-none" />
            <input type="text" value={editUrlInput} onChange={(e) => setEditUrlInput(e.target.value)} placeholder="https://youtu.be/..." className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white outline-none" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowVideoModal(false)} className="flex-1 py-2.5 rounded-xl bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer">취소</button>
              <button type="button" onClick={handleSaveYoutubeLink} className="flex-1 py-2.5 rounded-xl bg-[#2563EB] text-white font-black text-xs cursor-pointer">본당에 즉시 연동</button>
            </div>
          </div>
        </div>
      )}

      {modalZone && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setModalZone(null)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-white/20 rounded-3xl p-5 shadow-2xl space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-stone-950 font-black text-xs">{modalZone.badge}</span>
              <button type="button" onClick={() => setModalZone(null)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <h3 className="text-base font-black">{modalZone.title}</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">{modalZone.desc}</p>
            {modalZone.isElevator && onChangeFloor && (
              <div className="space-y-1.5 pt-1">
                {[
                  { fl: '1F', label: '1F LEGO 메인 로비 & 필로티 주차장' },
                  { fl: '2F', label: '2F LEGO 북카페 · 담임목사 목양실 · 행정사무실' },
                  { fl: '3F', label: '3F LEGO 대예배당 본당 (현재 층)' },
                  { fl: '4F', label: '4F LEGO 영유아 예배실 (온돌 마루 자모실)' },
                  { fl: '5F', label: '5F LEGO 소예배·찬양홀 · 조리실 · 워십댄스실' },
                  { fl: '6F', label: '6F 다음세대 교육관 · 새가족반' },
                  { fl: '7F', label: '7F LEGO 좋은나무 브릭월드' }
                ].map((item) => (
                  <button key={item.fl} type="button" onClick={() => { setModalZone(null); onChangeFloor(item.fl); }} className="w-full p-2.5 rounded-xl bg-white/10 hover:bg-emerald-600 text-left text-xs font-black flex justify-between cursor-pointer">
                    <span>{item.label}</span><span>탑승 이동 ➔</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}