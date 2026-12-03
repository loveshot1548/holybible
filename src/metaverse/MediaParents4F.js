// src/metaverse/MediaParents4F.js
// 4F LEGO Modular Infant & Parents Worship Hall (Studio HDRI · ABS Clearcoat PBR · Sculpted Minifigure · Crisp 2x DPR)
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

const DEFAULT_AVATAR_CONFIG = {
  gender: 'male',
  hairStyle: 'm_classic',
  isSkirt: false,
  shirtColor: '#F2CD37',
  pantsColor: '#0055BF',
  hairColor: '#27272A',
  hasSunglasses: false
};

const ABS_PLASTIC = {
  roughness: 0.16,
  metalness: 0.02,
  clearcoat: 0.86,
  clearcoatRoughness: 0.12
};

// =====================================================================
// 1. 싱글톤 사운드 엔진 (레고 스냅 · 엘리베이터 · 축도)
// =====================================================================
let sharedAudio4F = null;
function getAudio4F() {
  if (typeof window === 'undefined') return null;
  if (!sharedAudio4F) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) sharedAudio4F = new AudioCtx();
  }
  if (sharedAudio4F && sharedAudio4F.state === 'suspended') {
    sharedAudio4F.resume().catch(() => {});
  }
  return sharedAudio4F;
}

const playLegoSnapSound = () => {
  try {
    const ctx = getAudio4F();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.045);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.055);
  } catch (_) {}
};

const playElevatorDingSound = () => {
  try {
    const ctx = getAudio4F();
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
    const ctx = getAudio4F();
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
        return { url: val, id: parseYoutubeId(val), title: localStorage.getItem('daily_worship_video_title') || '3F 대예배당 담임목사님 설교 실시간 중계' };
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
          return { url: String(vUrl), id: parseYoutubeId(String(vUrl)), title: entry.sermonTitle || entry.qtTitle || entry.title || '주일 대예배 설교 실시간 중계' };
        }
      }
    }
  } catch (_) {}
  return { url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk', id: 'jfKfPfyJRdk', title: '기적이 상식이 되는 5일의 기도' };
};

const getSyncedPraiseVideo = (storeDailyData = null) => {
  try {
    const praiseUrl = localStorage.getItem('praise_active_video_url');
    if (praiseUrl && parseYoutubeId(praiseUrl)) {
      return { url: praiseUrl, id: parseYoutubeId(praiseUrl), title: localStorage.getItem('praise_active_video_title') || '좋은나무 찬양단 경배와 찬양 중계' };
    }
    const synced = getSyncedSermonVideo(storeDailyData);
    if (synced && synced.id) return { ...synced, title: '좋은나무 찬양단 경배와 찬양 중계' };
  } catch (_) {}
  return { url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk', id: 'jfKfPfyJRdk', title: '좋은나무 찬양단 경배와 찬양 라이브' };
};

// =====================================================================
// 3. 고해상도 512px 정품 LEGO ABS 텍스처 생성기
// =====================================================================
function makeCanvasTexture(drawFn, width = 512, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function makeLegoOndolTileTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#D9B98B'; ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = r % 2 === 0 ? '#F4E3C8' : '#EEDAB9';
      ctx.fillRect(0, y + 3, w, rh - 5);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, y + 3, w, 3);
      const off = (r % 2) * (w / 4);
      ctx.fillStyle = '#CFA975';
      for (let x = off; x < w; x += w / 2) ctx.fillRect(x, y, 3, rh);
    }
  }, 512, 512);
}

function makeLegoWoodBrickTexture(baseHex = '#C67B42', lineHex = '#8C4D20') {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = r % 2 === 0 ? baseHex : '#B86D36';
      ctx.fillRect(0, y + 3, w, rh - 5);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, y + 3, w, 3);
      ctx.fillStyle = lineHex; ctx.fillRect(0, y, w, 3);
      const off = (r % 2) * (w / 4);
      for (let x = off; x < w; x += w / 2) ctx.fillRect(x, y, 3, rh);
    }
  }, 512, 512);
}

function makePastelLegoMatTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const colors = ['#FEF08A', '#FBCFE8', '#BAE6FD', '#BBF7D0'];
    const bandH = h / 4;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = colors[i]; ctx.fillRect(0, i * bandH, w, bandH);
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 8; ctx.strokeRect(5, i * bandH + 4, w - 10, bandH - 8);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(8, i * bandH + 8, w - 16, 6);
    }
  }, 512, 512);
}

function makeKidsBookshelfTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#F5E6D3'; ctx.fillRect(0, 0, w, h);
    const palette = ['#F43F5E', '#38BDF8', '#FACC15', '#4ADE80', '#A78BFA', '#FB923C', '#EC4899'];
    const rows = 3, rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const baseY = (r + 1) * rowH - 12;
      let x = 12, idx = r * 11;
      while (x < w - 18) {
        const bw = 18 + ((idx * 5) % 16);
        const bh = rowH * (0.62 + ((idx * 11) % 22) * 0.01);
        ctx.fillStyle = palette[idx % palette.length];
        ctx.fillRect(x, baseY - bh, bw, bh);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(x + 3, baseY - bh + 10, bw - 6, 6);
        x += bw + 4; idx++;
      }
      ctx.fillStyle = '#B87E46';
      ctx.fillRect(0, baseY, w, 14);
    }
  }, 512, 340);
}

function makeBrushedSteelTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#CBD5E1'); grad.addColorStop(0.35, '#F8FAFC');
    grad.addColorStop(0.65, '#94A3B8'); grad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  }, 256, 256);
}

function makeClearGlassTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(138, 216, 245, 0.44)');
    grad.addColorStop(0.5, 'rgba(240, 249, 255, 0.20)');
    grad.addColorStop(1, 'rgba(138, 216, 245, 0.46)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  }, 512, 128);
}

function makeBrightMirrorTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#E0F2FE'); grad.addColorStop(0.45, '#FFFFFF');
    grad.addColorStop(0.75, '#BAE6FD'); grad.addColorStop(1, '#F0F9FF');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    for (let x = -60; x < w + 60; x += 120) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 35, 0); ctx.lineTo(x - 45, h); ctx.lineTo(x - 80, h); ctx.closePath(); ctx.fill();
    }
  }, 256, 128);
}

function makeLegoTileTexture(baseHex = '#94A3B8', altHex = '#8594A8', seamHex = '#64748B', grid = 8) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = seamHex; ctx.fillRect(0, 0, w, h);
    const step = w / grid;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? baseHex : altHex;
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, 3);
      }
    }
  }, 512, 512);
}

function makeRoomSignTexture(title, subTitle, badgeColor = '#10B981') {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath(); ctx.roundRect(12, 12, w - 24, h - 24, 34); ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = badgeColor; ctx.stroke();
    ctx.fillStyle = badgeColor; ctx.font = '900 23px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(subTitle, w / 2, 54);
    ctx.fillStyle = '#0F172A'; ctx.font = '900 45px sans-serif';
    ctx.fillText(title, w / 2, 124);
  }, 420, 175);
}

// =====================================================================
// 4. 4층 7대 인터랙션 존 · 물리 충돌 · 스마트 길찾기 · 성별 분리 NPC
// =====================================================================
const ZONES_4F = [
  { id: 'zone_4f_elev', code: '01', subCode: '엘베', name: '4F 엘리베이터 홀', pos: [-0.2, 0, 4.3], isElevator: true, badge: '01 4F 엘리베이터', title: '4층 LEGO 영유아 예배실 엘리베이터', desc: '실버 브릭 자동문이 열리며 1층~7층으로 이동합니다.' },
  { id: 'zone_4f_stairs', code: '02', subCode: '계단', name: '4F 계단실', pos: [-2.8, 0, 4.1], isElevator: true, badge: '02 4F 계단실', title: '3층 대예배당 연결 계단실', desc: '바로 아래층 3층 본당과 위층 교육관으로 연결됩니다.' },
  { id: 'zone_4f_left_ondol', code: '03', subCode: '좌측마루', name: '좌측 온돌 마루', pos: [-2.6, 0, 0.2], seatTarget: { x: -2.25, z: 0.45, rotY: Math.PI, rowLabel: '4F 좌측 온돌 마루 예배석' }, isSeatZone: true, badge: '03 좌측 온돌 마루', title: '좌측 온돌 마루 & 수유·낮잠 케어존', desc: '파스텔 폴더매트와 좌식 방석, 회전 모빌 레고 아기침대, 수유 소파, 젖병 소독기가 완비되어 있습니다.' },
  { id: 'zone_4f_right_ondol', code: '04', subCode: '우측마루', name: '우측 온돌 마루', pos: [2.2, 0, 0.2], seatTarget: { x: 1.75, z: 0.45, rotY: Math.PI, rowLabel: '4F 우측 온돌 마루 예배석' }, isSeatZone: true, badge: '04 우측 온돌 마루', title: '우측 온돌 마루 & 유아 플레이존', desc: '레고 파스텔 미끄럼틀, 흔들목마, 놀이 블록, 그림책 교구장이 있어 유아들과 편안히 예배드릴 수 있습니다.' },
  { id: 'zone_4f_front_glass', code: '05', subCode: '통유리·TV', name: '전면 통유리창 & TV', pos: [-1.2, 0, -2.6], isTvZone: true, badge: '05 전면 통유리·TV', title: '전면 방음 통유리창 & 실시간 중계 TV', desc: '아래쪽 3층 대예배당 강단이 내려다보이며 코너 TV로 말씀과 찬양이 중계됩니다.' },
  { id: 'zone_4f_partition', code: '06', subCode: '파티션·축도', name: '중앙 파티션 & 축도', pos: [-0.15, 0, 1.1], isBlessingZone: true, badge: '06 자녀축도·파티션', title: '영유아부 자녀·가정 축도(홀리라이트)', desc: '최수경·이성현·방희곤 목사님께 우리 아기와 가정을 위한 축도를 받을 수 있습니다.' },
  { id: 'zone_4f_restroom', code: '07', subCode: '기저귀·화장실', name: '기저귀 교환 & 화장실', pos: [3.2, 0, 3.5], roomTarget: [3.5, 3.5], badge: '07 화장실·기저귀교환', title: '기저귀 교환대 & 전용 화장실', desc: '기저귀 교환대, 옐로우 세면대, 큐비클 부스 2칸, 핸드드라이어가 완비되어 있습니다.' }
];

const SOLID_WALL_BOXES_4F = [
  { minX: -0.35, maxX: 0.05, minZ: -4.2, maxZ: 0.70 },
  { minX: -0.35, maxX: 0.05, minZ: 1.98, maxZ: 2.35 },
  { minX: -6.3, maxX: -4.6, minZ: -1.8, maxZ: 2.0 },
  { minX: -6.5, maxX: -3.25, minZ: 2.15, maxZ: 2.55 },
  { minX: 2.15, maxX: 6.5, minZ: 2.05, maxZ: 2.45 },
  { minX: 1.95, maxX: 2.35, minZ: 2.1, maxZ: 2.95 },
  { minX: 1.95, maxX: 2.35, minZ: 4.05, maxZ: 6.0 },
  { minX: -1.8, maxX: 1.4, minZ: 4.9, maxZ: 6.5 }
];

function resolveCollision4F(nx, nz, radius = 0.26) {
  let x = Math.max(-5.9, Math.min(5.9, nx));
  let z = Math.max(-3.3, Math.min(4.8, nz));
  for (const box of SOLID_WALL_BOXES_4F) {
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

function computeSmartPath4F(sx, sz, rawEx, rawEz) {
  const [ex, ez] = resolveCollision4F(rawEx, rawEz);
  const waypoints = [];
  const startInRestroom = sx > 2.15 && sz > 2.25;
  const endInRestroom = ex > 2.15 && ez > 2.25;
  if (startInRestroom && !endInRestroom) waypoints.push([2.7, 3.5], [1.4, 3.5]);
  const curX = waypoints.length > 0 ? waypoints[waypoints.length - 1][0] : sx;
  const curZ = waypoints.length > 0 ? waypoints[waypoints.length - 1][1] : sz;
  if ((curX + 0.15) * (ex + 0.15) < 0 && (curZ < 2.2 || ez < 2.2)) waypoints.push([-0.15, 1.45]);
  if (!startInRestroom && endInRestroom) waypoints.push([1.4, 3.5], [2.7, 3.5]);
  waypoints.push([ex, ez]);
  return waypoints;
}

const NPCS_4F = [
  { id: 'pastor_choi_4f', name: '최수경 목사님 (영유아부)', role: '영유아부 담당목사 · 자녀 축복기도', isPastor: true, canBless: true, x: -0.65, y: 0.08, z: -2.15, rotY: 0.15, gender: 'female', hairStyle: 'f_bob', isSkirt: true, autoWave: true, shirt: '#8B5CF6', pants: '#EDE9FE', hair: '#3F2305', dialogues: ['사랑하는 아기와 부모님들 축복합니다! 따뜻한 레고 온돌 자모실에 오신 걸 환영해요', '저를 클릭하시면 우리 아이와 가정을 위한 [거룩한 축도]를 받으실 수 있어요'] },
  { id: 'mom_left_1', name: '김집사 (아기엄마)', role: '영아부 자모실 성도', x: -3.55, y: 0.08, z: -0.55, rotY: Math.PI, seated: true, gender: 'female', hairStyle: 'f_long', isSkirt: true, shirt: '#F472B6', pants: '#FCE7F3', hair: '#5C3A21', dialogues: ['통유리창 너머로 3층 본당 강대상이랑 우물천장이 한눈에 내려다보여서 현장감이 최고예요'] },
  { id: 'dad_left_1', name: '이성도 (아기아빠)', role: '새가족 젊은부부 성도', x: -2.25, y: 0.08, z: -1.55, rotY: Math.PI, seated: true, gender: 'male', hairStyle: 'm_classic', shirt: '#38BDF8', pants: '#1E293B', hair: '#18181B', dialogues: ['아기가 울어도 방음 통유리창 덕분에 마음 편히 코너 중계 TV로 말씀에 집중할 수 있네요'] },
  { id: 'mom_right_1', name: '박자매 (유아엄마)', role: '유아부 자모실 성도', x: 1.75, y: 0.08, z: -1.55, rotY: Math.PI, seated: true, gender: 'female', hairStyle: 'f_ponytail', isSkirt: true, shirt: '#FACC15', pants: '#FEF08A', hair: '#78350F', dialogues: ['우측 마루는 레고 놀이매트랑 미끄럼틀, 흔들목마가 있어서 아이가 놀면서 예배드리기 딱 좋아요'] },
  { id: 'usher_4f', name: '최권사 (자모실 섬김이)', role: '4층 영유아 자모실 안내위원', x: -0.95, y: 0.08, z: 1.35, patrolZ: [0.4, 2.0], gender: 'female', hairStyle: 'f_bun', isSkirt: true, autoWave: true, shirt: '#10B981', pants: '#D1FAE5', hair: '#451A03', dialogues: ['오른쪽 아래 화장실에 기저귀 교환대와 핸드드라이어, 유아 세면대가 깨끗하게 준비되어 있어요!'] },
  { id: 'baby_left', name: '하은이 (영아)', role: '예수님의 사랑받는 아기', x: -3.05, y: 0.08, z: -0.45, rotY: 0.4, isBaby: true, seated: true, gender: 'female', hairStyle: 'f_bob', isSkirt: true, shirt: '#FDE047', pants: '#FFFFFF', hair: '#5C3A21', dialogues: ['까르르~ 엄마 아빠랑 따뜻한 온돌 매트 위에서 찬양 들으니까 너무 좋아요'] },
  { id: 'baby_right', name: '하준이 (유아)', role: '예수님의 꿈나무 유아', x: 2.35, y: 0.08, z: 1.15, rotY: -0.6, isBaby: true, autoWave: true, gender: 'male', hairStyle: 'm_crop', shirt: '#60A5FA', pants: '#FEF08A', hair: '#451A03', dialogues: ['레고 미끄럼틀이랑 흔들목마도 타고 그림책도 보면서 예수님 사랑 배워요'] }
];

// =====================================================================
// 5. 축도 홀리라이트 · 스마트 컷어웨이 · 홀로그램 마커 · 원격 성도
// =====================================================================
function HolyLightBeamEffect4F({ targetPos, pastorName, targetName }) {
  const beamRef = useRef(), ring1Ref = useRef(), ring2Ref = useRef(), particlesRef = useRef();

  const blessingBannerTex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(120, 53, 15, 0.94)'); grad.addColorStop(0.5, 'rgba(217, 119, 6, 0.98)'); grad.addColorStop(1, 'rgba(120, 53, 15, 0.94)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(10, 10, w - 20, h - 20, 32); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#FEF08A'; ctx.stroke();
    ctx.fillStyle = '#FEF08A'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${pastorName || '최수경 목사님'}의 영유아·가정 축도`, w / 2, 46);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 26px serif';
    ctx.fillText(`${targetName} 가정과 아기 위에 지혜와 키가 자라가는`, w / 2, 88);
    ctx.fillText(`하늘의 신령한 복이 영원히 함께할지어다! 아멘`, w / 2, 126);
  }, 600, 150), [pastorName, targetName]);

  useEffect(() => () => blessingBannerTex.dispose(), [blessingBannerTex]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (beamRef.current) { const p = 1 + Math.sin(t * 5) * 0.08; beamRef.current.scale.set(p, 1, p); }
    if (ring1Ref.current) ring1Ref.current.rotation.z = t * 1.8;
    if (ring2Ref.current) { ring2Ref.current.rotation.z = -t * 2.2; ring2Ref.current.position.y = 0.5 + ((t * 0.8) % 2.2); }
    if (particlesRef.current) { particlesRef.current.rotation.y = t * 1.2; particlesRef.current.position.y = (t * 0.9) % 2.0; }
  });

  if (!targetPos) return null;
  return (
    <group position={[targetPos[0], 0.08, targetPos[2]]}>
      <mesh ref={beamRef} position={[0, 2.8, 0]}><cylinderGeometry args={[0.88, 0.62, 5.6, 20, 1, true]} /><meshBasicMaterial color="#FDE047" transparent opacity={0.38} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <mesh ref={ring1Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[0.50, 0.72, 24]} /><meshBasicMaterial color="#FACC15" side={THREE.DoubleSide} transparent opacity={0.9} /></mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.0, 0]}><ringGeometry args={[0.42, 0.50, 20]} /><meshBasicMaterial color="#FFFFFF" side={THREE.DoubleSide} transparent opacity={0.85} /></mesh>
      <group ref={particlesRef}>
        {Array.from({ length: 10 }).map((_, i) => {
          const ang = (i / 10) * Math.PI * 2;
          return <mesh key={i} position={[Math.cos(ang) * 0.42, (i / 10) * 2.0, Math.sin(ang) * 0.42]}><boxGeometry args={[0.07, 0.07, 0.07]} /><meshBasicMaterial color={i % 2 === 0 ? '#FFFFFF' : '#FDE047'} /></mesh>;
        })}
      </group>
      <pointLight position={[0, 2.4, 0]} intensity={4.5} distance={6.0} color="#FDE047" />
      <Billboard position={[0, 2.25, 0]}><mesh renderOrder={30}><planeGeometry args={[2.5, 0.62]} /><meshBasicMaterial map={blessingBannerTex} transparent depthTest={false} /></mesh></Billboard>
    </group>
  );
}

function SmartCutawayWall4F({ wallSide, minOpacity = 0.08, children }) {
  const groupRef = useRef();
  useFrame(({ camera }) => {
    if (!groupRef.current) return;
    let shouldFade = false;
    if (wallSide === 'south' && camera.position.z > 4.0) shouldFade = true;
    if (wallSide === 'west' && camera.position.x < -4.2) shouldFade = true;
    if (wallSide === 'east' && camera.position.x > 4.2) shouldFade = true;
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

function HologramMarker4F({ zone, isSelected, onSelect }) {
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
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.beginPath(); ctx.roundRect(w / 2 + 24, h / 2 + 6, 114, 44, 14); ctx.fill();
      ctx.fillStyle = '#ECFDF5'; ctx.font = 'bold 21px sans-serif'; ctx.fillText(zone.subCode, w / 2 + 81, h / 2 + 28);
    }
  }, 320, 196), [zone.code, zone.subCode]);

  useEffect(() => () => badgeTex.dispose(), [badgeTex]);
  useFrame(({ clock }) => { if (pulseRef.current) { const s = 1 + Math.sin(clock.elapsedTime * 3.2) * 0.05; pulseRef.current.scale.set(s, s, 1); } });

  return (
    <group position={zone.pos} onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); onSelect(zone); }}>
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.095, 0]}><ringGeometry args={[0.40, 0.50, 24]} /><meshBasicMaterial color="#34D399" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.090, 0]}><circleGeometry args={[0.40, 24]} /><meshBasicMaterial color="#10B981" transparent opacity={isSelected ? 0.45 : 0.22} /></mesh>
      <Billboard position={[0.06, 0.42, 0]}><mesh><planeGeometry args={[0.74, 0.42]} /><meshBasicMaterial map={badgeTex} transparent depthWrite={false} /></mesh></Billboard>
    </group>
  );
}

function RemoteMultiplayerAvatar4F({ peer, onClickPeer }) {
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

  const py = (peer.z ?? 0.45) < 2.2 ? 0.08 : 0.0;
  return (
    <SharedChibiAvatar
      position={[peer.x || -2.25, py, peer.z || 0.45]}
      targetPosition={[peer.x || -2.25, py, peer.z || 0.45]}
      rotationY={peer.rotY || Math.PI}
      gender={peer.avatar?.gender || 'male'}
      hairStyle={peer.avatar?.hairStyle || 'm_classic'}
      isSkirt={Boolean(peer.avatar?.isSkirt)}
      hasSunglasses={Boolean(peer.avatar?.hasSunglasses)}
      isSeated={Boolean(peer.seated)}
      emote={peer.emote === 'lullaby' ? 'pray' : (peer.emote || null)}
      shirtColor={peer.avatar?.shirtColor || '#38BDF8'}
      pantsColor={peer.avatar?.pantsColor || '#1E293B'}
      hairColor={peer.avatar?.hairColor || '#27272A'}
      nameTagTexture={nameTagTex}
      speechBubbleText={peer.chatMsg ? `${peer.name}: ${peer.chatMsg}` : null}
      onClick={(e) => { e.stopPropagation(); if (onClickPeer) onClickPeer(peer); }}
    />
  );
}

// =====================================================================
// 6. 4층 전용 정품 LEGO 소품 (좌식 방석 · 모빌 아기침대 · 미끄럼틀 · 흔들목마 · 엘리베이터)
// =====================================================================
function LegoCushionOndolSet({ position, cushionColor = '#F472B6', isSelected, onClick }) {
  return (
    <group position={position} onClick={onClick}>
      <group position={[0, 0, -0.38]}>
        <mesh position={[-0.12, 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.14, 0.045, 8, 16]} /><meshPhysicalMaterial color="#FEF3C7" {...ABS_PLASTIC} /></mesh>
        <mesh position={[0.20, 0.05, 0.04]}><cylinderGeometry args={[0.028, 0.032, 0.10, 10]} /><meshPhysicalMaterial color="#FFFFFF" {...ABS_PLASTIC} /></mesh>
        <mesh position={[0.20, 0.11, 0.04]}><sphereGeometry args={[0.022, 8, 8]} /><meshPhysicalMaterial color="#F2CD37" {...ABS_PLASTIC} /></mesh>
      </group>
      <RoundedBox args={[0.64, 0.08, 0.56]} position={[0, 0.04, 0]} radius={0.025} castShadow receiveShadow><meshPhysicalMaterial color={isSelected ? '#FACC15' : cushionColor} {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[0.62, 0.34, 0.08]} position={[0, 0.22, 0.24]} rotation={[0.15, 0, 0]} radius={0.025} castShadow><meshPhysicalMaterial color={isSelected ? '#FACC15' : cushionColor} {...ABS_PLASTIC} /></RoundedBox>
    </group>
  );
}

function LegoBabyCrib4F({ position, oakTex }) {
  const mobileRef = useRef();
  useFrame((_, delta) => { if (mobileRef.current) mobileRef.current.rotation.y += delta * 0.85; });

  return (
    <group position={position}>
      <RoundedBox args={[1.15, 0.14, 1.65]} position={[0, 0.22, 0]} radius={0.02} castShadow receiveShadow><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[1.02, 0.10, 1.52]} position={[0, 0.32, 0]} radius={0.025}><meshPhysicalMaterial color="#FFFFFF" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[0.98, 0.05, 0.95]} position={[0, 0.36, 0.22]} radius={0.02}><meshPhysicalMaterial color="#A7F3D0" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[0.46, 0.06, 0.28]} position={[0, 0.38, -0.46]} radius={0.025}><meshPhysicalMaterial color="#FEF08A" {...ABS_PLASTIC} /></RoundedBox>
      {[-0.80, 0.80].map((cz, ci) => (<RoundedBox key={ci} args={[1.15, 0.78, 0.06]} position={[0, 0.45, cz]} radius={0.02} castShadow><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>))}
      {[-0.54, 0.54].map((cx, side) => (
        <group key={side} position={[cx, 0, 0]}>
          <RoundedBox args={[0.05, 0.06, 1.60]} position={[0, 0.78, 0]} radius={0.015}><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
          {[-0.6, -0.3, 0, 0.3, 0.6].map((sz, si) => (<mesh key={si} position={[0, 0.52, sz]}><cylinderGeometry args={[0.016, 0.016, 0.52, 8]} /><meshPhysicalMaterial color="#FDFBF7" {...ABS_PLASTIC} /></mesh>))}
        </group>
      ))}
      <group position={[-0.52, 0.78, -0.25]}>
        <mesh position={[0, 0.28, 0]}><cylinderGeometry args={[0.016, 0.016, 0.56, 8]} /><meshPhysicalMaterial color="#FFFFFF" {...ABS_PLASTIC} /></mesh>
        <group ref={mobileRef} position={[0.25, 0.52, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.012, 0.012, 0.38, 8]} /><meshPhysicalMaterial color="#F2CD37" {...ABS_PLASTIC} /></mesh>
          {[[-0.16, -0.14, 0, '#F472B6'], [0.16, -0.14, 0, '#38BDF8'], [0, -0.16, 0.16, '#F2CD37'], [0, -0.16, -0.16, '#2ECC71']].map(([mx, my, mz, mcol], mi) => (
            <RoundedBox key={mi} args={[0.08, 0.08, 0.08]} position={[mx, my, mz]} radius={0.015}><meshPhysicalMaterial color={mcol} {...ABS_PLASTIC} /></RoundedBox>
          ))}
        </group>
      </group>
    </group>
  );
}

function LegoToddlerSlide4F({ position, rotationY = 0 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-0.24, 0.24].map((sx, si) => (<RoundedBox key={si} args={[0.06, 0.62, 1.15]} position={[sx, 0.31, 0]} radius={0.025} castShadow><meshPhysicalMaterial color="#F472B6" {...ABS_PLASTIC} /></RoundedBox>))}
      {[0.16, 0.32, 0.48].map((sy, idx) => (<RoundedBox key={idx} args={[0.42, 0.05, 0.14]} position={[0, sy, -0.44 + idx * 0.12]} radius={0.012}><meshPhysicalMaterial color="#F2CD37" {...ABS_PLASTIC} /></RoundedBox>))}
      <RoundedBox args={[0.42, 0.05, 0.96]} position={[0, 0.31, 0.16]} rotation={[0.48, 0, 0]} radius={0.015} castShadow><meshPhysicalMaterial color="#38BDF8" {...ABS_PLASTIC} /></RoundedBox>
    </group>
  );
}

function AnimatedStainlessElevator4F({ position, playerIdxRef, forceOpen, onClickElevator, signTex, showRoomSigns }) {
  const leftDoorRef = useRef(), rightDoorRef = useRef(), wasOpenRef = useRef(false);
  const steelTex = useMemo(() => makeBrushedSteelTexture(), []);
  const mirrorTex = useMemo(() => makeBrightMirrorTexture(), []);
  const oakTex = useMemo(() => makeLegoWoodBrickTexture('#C67B42', '#8C4D20'), []);

  useEffect(() => () => { steelTex.dispose(); mirrorTex.dispose(); oakTex.dispose(); }, [steelTex, mirrorTex, oakTex]);
  useFrame((_, delta) => {
    if (!leftDoorRef.current || !rightDoorRef.current) return;
    const [px, , pz] = playerIdxRef.current || [0, 0, 0];
    const isOpen = forceOpen || Math.hypot(px - position[0], pz - (position[2] - 0.6)) < 1.95;
    if (isOpen && !wasOpenRef.current) { wasOpenRef.current = true; playElevatorDingSound(); }
    else if (!isOpen && wasOpenRef.current) wasOpenRef.current = false;
    leftDoorRef.current.position.x = THREE.MathUtils.lerp(leftDoorRef.current.position.x, isOpen ? -0.92 : -0.34, delta * 6.5);
    rightDoorRef.current.position.x = THREE.MathUtils.lerp(rightDoorRef.current.position.x, isOpen ? 0.92 : 0.34, delta * 6.5);
  });

  return (
    <group position={position} onClick={(e) => { e.stopPropagation(); if (onClickElevator) onClickElevator(); }}>
      <group position={[0, 0, 0.38]}>
        <RoundedBox args={[1.65, 0.06, 0.72]} position={[0, 0.03, 0]} radius={0.01}><meshPhysicalMaterial color="#F8FAFC" {...ABS_PLASTIC} /></RoundedBox>
        <RoundedBox args={[1.65, 0.06, 0.72]} position={[0, 2.08, 0]} radius={0.01}><meshBasicMaterial color="#FFFBEB" /></RoundedBox>
        <RoundedBox args={[1.65, 2.12, 0.06]} position={[0, 1.06, 0.32]} radius={0.01}><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
        <mesh position={[0, 1.38, 0.28]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.25, 0.95]} /><meshBasicMaterial map={mirrorTex} /></mesh>
      </group>
      <group position={[0, 1.02, 0.04]}>
        <RoundedBox ref={leftDoorRef} args={[0.67, 2.02, 0.05]} position={[-0.34, 0, 0]} radius={0.01} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial map={steelTex} color="#CBD5E1" metalness={0.68} roughness={0.16} clearcoat={0.85} /></RoundedBox>
        <RoundedBox ref={rightDoorRef} args={[0.67, 2.02, 0.05]} position={[0.34, 0, 0]} radius={0.01} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial map={steelTex} color="#CBD5E1" metalness={0.68} roughness={0.16} clearcoat={0.85} /></RoundedBox>
      </group>
      <RoundedBox args={[0.28, 2.28, 0.24]} position={[-0.82, 1.14, 0]} radius={0.015} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial color="#94A3B8" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[0.28, 2.28, 0.24]} position={[0.82, 1.14, 0]} radius={0.015} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial color="#94A3B8" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[1.92, 0.26, 0.25]} position={[0, 2.15, 0]} radius={0.015} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial color="#94A3B8" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[0.75, 2.28, 0.20]} position={[-1.32, 1.14, 0.02]} radius={0.015}><meshPhysicalMaterial color="#F4F6F8" {...ABS_PLASTIC} /></RoundedBox>
      <RoundedBox args={[0.75, 2.28, 0.20]} position={[1.32, 1.14, 0.02]} radius={0.015}><meshPhysicalMaterial color="#F4F6F8" {...ABS_PLASTIC} /></RoundedBox>
      {showRoomSigns && <Billboard position={[0, 2.55, 0]}><mesh><planeGeometry args={[1.15, 0.52]} /><meshBasicMaterial map={signTex} transparent /></mesh></Billboard>}
    </group>
  );
}

// =====================================================================
// 7. 4층 LEGO 모듈러 영유아 예배실(자모실) 전체 디오라마
// =====================================================================
function FourFloorMasterpieceDiorama({
  activeZoneId, onSelectZone, seatedInfo, onSitOnMat, onOpenSermonTv, onSelectNpcForChat,
  sermonTitle, activeNpcChatIdx, showRoomSigns, playerIdxRef, isElevatorModalOpen, remotePeers, onSelectRemotePeer, holyLightEvent
}) {
  const ondolTex = useMemo(() => makeLegoOndolTileTexture(), []);
  const oakTex = useMemo(() => makeLegoWoodBrickTexture('#C67B42', '#8C4D20'), []);
  const folderMatTex = useMemo(() => makePastelLegoMatTexture(), []);
  const kidsBooksTex = useMemo(() => makeKidsBookshelfTexture(), []);
  const glassTex = useMemo(() => makeClearGlassTexture(), []);
  const mirrorTex = useMemo(() => makeBrightMirrorTexture(), []);
  const greyRestroomTileTex = useMemo(() => makeLegoTileTexture('#94A3B8', '#8594A8', '#64748B', 8), []);
  const hallTileTex = useMemo(() => makeLegoTileTexture('#F4F6F8', '#E9EEF4', '#CBD5E1', 8), []);

  const wallTopStuds = useMemo(() => {
    const pts = [];
    for (let z = -5.2; z <= 5.6; z += 0.48) {
      pts.push([-6.4, 2.53, z]);
      pts.push([6.2, 2.53, z]);
    }
    return pts;
  }, []);

  const interiorStuds = useMemo(() => {
    const pts = [];
    for (let x = 2.4; x <= 5.8; x += 0.42) pts.push([x, 1.25, 2.25]);
    for (let x = -6.0; x <= -4.0; x += 0.42) pts.push([x, 1.25, 2.50]);
    return pts;
  }, []);

  const liveTvTex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1E3A8A'); grad.addColorStop(1, '#090D16');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#F43F5E'; ctx.beginPath(); ctx.roundRect(w / 2 - 115, 28, 230, 36, 12); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 20px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('LIVE · 3F 본당 예배 중계', w / 2, 52);
    ctx.font = '900 38px serif'; ctx.fillText(sermonTitle || '주일 대예배 실황', w / 2, 130);
    ctx.fillStyle = '#FDE047'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('TV 또는 방석을 클릭하면 예배 영상이 켜집니다', w / 2, 195);
  }, 512, 256), [sermonTitle]);

  const signs = useMemo(() => ({
    frontGlass: makeRoomSignTexture('전면 통유리창 (3F 본당)', '아래층 3F 대예배당 실시간 조망', '#0284C7'),
    leftOndol: makeRoomSignTexture('좌측 온돌 마루', '영아 안전매트 · 아기침대 · 수유존', '#EC4899'),
    rightOndol: makeRoomSignTexture('우측 온돌 마루', '유아 안전매트 · 미끄럼틀 · 놀이존', '#F59E0B'),
    partition: makeRoomSignTexture('중앙 유리 파티션', '좌·우 마루 방음 분리 도어', '#10B981'),
    restroom: makeRoomSignTexture('화장실 · 기저귀교환', '큐비클 부스 · 핸드드라이어 · 세면대', '#6366F1'),
    stairs: makeRoomSignTexture('4F 계단실', '3F 대예배당 직결 계단', '#64748B'),
    elevator: makeRoomSignTexture('4F 엘리베이터', '자동문 개폐 · 전 층(1F~7F) 이동', '#10B981')
  }), []);

  useEffect(() => () => {
    [ondolTex, oakTex, folderMatTex, kidsBooksTex, glassTex, mirrorTex, greyRestroomTileTex, hallTileTex, liveTvTex].forEach((t) => t.dispose());
    Object.values(signs).forEach((t) => t.dispose());
  }, [ondolTex, oakTex, folderMatTex, kidsBooksTex, glassTex, mirrorTex, greyRestroomTileTex, hallTileTex, liveTvTex, signs]);

  return (
    <group>
      {/* 0. 유광 블랙 레고 모듈러 베이스 · 복도 바닥 · 온돌 마루 */}
      <RoundedBox args={[14.8, 0.34, 14.2]} position={[0, -0.19, 0]} radius={0.04} receiveShadow>
        <meshPhysicalMaterial color="#18181B" roughness={0.18} metalness={0.10} clearcoat={0.85} clearcoatRoughness={0.14} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 3.8]} receiveShadow>
        <planeGeometry args={[12.8, 3.6]} />
        <meshPhysicalMaterial map={hallTileTex} roughness={0.16} clearcoat={0.82} />
      </mesh>
      <RoundedBox args={[12.8, 0.08, 6.2]} position={[0, 0.04, -0.9]} radius={0.02} receiveShadow>
        <meshPhysicalMaterial map={ondolTex} roughness={0.18} clearcoat={0.78} />
      </RoundedBox>
      <RoundedBox args={[12.8, 0.09, 0.18]} position={[0, 0.045, 2.2]} radius={0.01} castShadow>
        <meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} />
      </RoundedBox>

      {/* 1. 북쪽 전면 방음 통유리창 & 아래층 3F 본당 입체 조망 & 코너 TV 2대 */}
      <group position={[0, 0, -4.05]}>
        <group position={[0, 0, -1.65]}>
          <RoundedBox args={[13.6, 4.4, 0.2]} position={[0, 0.6, -1.1]} radius={0.02}><meshPhysicalMaterial color="#452712" {...ABS_PLASTIC} /></RoundedBox>
          {Array.from({ length: 18 }).map((_, i) => (
            <RoundedBox key={`b3_${i}`} args={[0.14, 4.2, 0.08]} position={[-5.1 + i * 0.6, 0.6, -0.98]} radius={0.01}><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
          ))}
          <RoundedBox args={[3.8, 1.75, 0.08]} position={[0, 1.15, -0.88]} radius={0.02}><meshBasicMaterial map={liveTvTex} /></RoundedBox>
          <RoundedBox args={[8.4, 0.25, 1.4]} position={[0, -0.95, -0.3]} radius={0.02}><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
          <RoundedBox args={[0.95, 0.75, 0.5]} position={[0, -0.45, -0.2]} radius={0.02}><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
          <mesh position={[0, 2.55, -0.2]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.6, 0.12, 10, 28]} /><meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={1.6} /></mesh>
        </group>

        <RoundedBox args={[12.8, 0.58, 0.36]} position={[0, 0.32, 0.12]} radius={0.02} castShadow receiveShadow><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
        <RoundedBox args={[12.9, 0.06, 0.44]} position={[0, 0.62, 0.12]} radius={0.015}><meshPhysicalMaterial color="#9C5E26" {...ABS_PLASTIC} /></RoundedBox>

        {[-6.3, -3.15, -0.15, 3.15, 6.3].map((gx, gi) => (<RoundedBox key={gi} args={[0.14, 2.15, 0.16]} position={[gx, 1.68, 0]} radius={0.01}><meshPhysicalMaterial color="#1E293B" {...ABS_PLASTIC} /></RoundedBox>))}
        <RoundedBox args={[12.8, 0.14, 0.18]} position={[0, 2.72, 0]} radius={0.01}><meshPhysicalMaterial color="#1E293B" {...ABS_PLASTIC} /></RoundedBox>
        <mesh position={[0, 1.68, 0]}><planeGeometry args={[12.6, 1.98]} /><meshBasicMaterial map={glassTex} transparent opacity={0.76} /></mesh>

        {[[-4.85, 1.62, 0.55, 0.38], [1.45, 1.62, 0.55, 0.35]].map(([tvX, tvY, tvZ, tvRot], ti) => (
          <group key={`corner_tv_${ti}`} position={[tvX, tvY, tvZ]} rotation={[0.08, tvRot, 0]} onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); if (onOpenSermonTv) onOpenSermonTv(); }}>
            <RoundedBox args={[1.85, 1.02, 0.07]} radius={0.02} castShadow><meshPhysicalMaterial color="#18181B" {...ABS_PLASTIC} /></RoundedBox>
            <mesh position={[0, 0, 0.04]}><planeGeometry args={[1.74, 0.92]} /><meshBasicMaterial map={liveTvTex} /></mesh>
          </group>
        ))}

        {showRoomSigns && <Billboard position={[-1.6, 2.55, 0.2]}><mesh onClick={(e) => { e.stopPropagation(); if (onOpenSermonTv) onOpenSermonTv(); }}><planeGeometry args={[1.25, 0.52]} /><meshBasicMaterial map={signs.frontGlass} transparent /></mesh></Billboard>}
      </group>

      {/* 2. 중앙 방음 유리 파티션 */}
      <group position={[-0.15, 0.08, 0]}>
        <RoundedBox args={[0.14, 0.95, 4.6]} position={[0, 0.48, -1.6]} radius={0.015} castShadow><meshPhysicalMaterial color="#F4F6F8" {...ABS_PLASTIC} /></RoundedBox>
        <RoundedBox args={[0.16, 1.45, 0.14]} position={[0, 1.68, -3.85]} radius={0.01}><meshPhysicalMaterial color="#1E293B" {...ABS_PLASTIC} /></RoundedBox>
        <RoundedBox args={[0.16, 1.45, 0.14]} position={[0, 1.68, 0.68]} radius={0.01}><meshPhysicalMaterial color="#1E293B" {...ABS_PLASTIC} /></RoundedBox>
        <RoundedBox args={[0.16, 0.12, 4.6]} position={[0, 2.38, -1.6]} radius={0.01}><meshPhysicalMaterial color="#1E293B" {...ABS_PLASTIC} /></RoundedBox>
        <mesh position={[0, 1.66, -1.6]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[4.4, 1.38]} /><meshBasicMaterial map={glassTex} transparent opacity={0.72} /></mesh>
        <RoundedBox args={[0.08, 1.85, 0.92]} position={[0.22, 0.92, 1.15]} rotation={[0, 0.48, 0]} radius={0.015} castShadow><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
        {showRoomSigns && <Billboard position={[0, 2.05, -0.5]}><mesh><planeGeometry args={[1.18, 0.50]} /><meshBasicMaterial map={signs.partition} transparent /></mesh></Billboard>}
      </group>

      {/* 3. 좌측 온돌 마루 (영아 안전매트 · 모빌 아기침대 · 수유 소파 · 젖병 소독기) */}
      <group position={[0, 0.08, 0]}>
        <RoundedBox args={[3.4, 0.025, 3.6]} position={[-2.9, 0.012, -0.55]} radius={0.015} receiveShadow><meshPhysicalMaterial map={folderMatTex} roughness={0.22} clearcoat={0.65} /></RoundedBox>
        {[-1.55, -0.55, 0.45].map((rz, rIdx) =>
          [-3.55, -2.25].map((cx, cIdx) => {
            const colors = ['#F472B6', '#38BDF8', '#2ECC71', '#F2CD37', '#A78BFA', '#FE8A18'];
            return (
              <LegoCushionOndolSet
                key={`lm_${rIdx}_${cIdx}`}
                position={[cx, 0.02, rz]}
                cushionColor={colors[(rIdx * 2 + cIdx) % colors.length]}
                isSelected={seatedInfo && Math.hypot(seatedInfo.x - cx, seatedInfo.z - rz) < 0.3}
                onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); onSitOnMat({ x: cx, z: rz, rotY: Math.PI, rowLabel: `4F 좌측 온돌마루 ${rIdx + 1}열 방석` }); }}
              />
            );
          })
        )}
        <LegoBabyCrib4F position={[-5.35, 0, 0.95]} oakTex={oakTex} />
        <group position={[-5.45, 0, -2.55]} rotation={[0, Math.PI / 4, 0]} onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); onSitOnMat({ x: -5.45, z: -2.55, rotY: Math.PI / 4, rowLabel: '4F 좌측 마루 수유 소파' }); }}>
          <RoundedBox args={[0.76, 0.24, 0.70]} position={[0, 0.18, 0]} radius={0.04} castShadow><meshPhysicalMaterial color="#FFFBEB" {...ABS_PLASTIC} /></RoundedBox>
          <RoundedBox args={[0.72, 0.50, 0.16]} position={[0, 0.48, -0.25]} rotation={[-0.15, 0, 0]} radius={0.04} castShadow><meshPhysicalMaterial color="#FFFBEB" {...ABS_PLASTIC} /></RoundedBox>
        </group>
        <group position={[-5.65, 0, -1.15]}>
          <RoundedBox args={[0.58, 0.82, 1.55]} position={[0, 0.41, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#FFFFFF" {...ABS_PLASTIC} /></RoundedBox>
          <RoundedBox args={[0.62, 0.06, 1.62]} position={[0, 0.84, 0]} radius={0.015}><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
          <RoundedBox args={[0.36, 0.42, 0.38]} position={[0.04, 1.08, -0.35]} radius={0.02}><meshPhysicalMaterial color="#A7F3D0" {...ABS_PLASTIC} /></RoundedBox>
          <mesh position={[0.04, 1.02, 0.32]}><cylinderGeometry args={[0.10, 0.12, 0.28, 12]} /><meshPhysicalMaterial color="#FEF08A" {...ABS_PLASTIC} /></mesh>
        </group>
        <BotanicalMultiLeafPlant position={[-5.65, 0, -3.25]} variant="ficus_tree" scale={0.85} />
        {showRoomSigns && <Billboard position={[-2.9, 1.55, 0.2]}><mesh><planeGeometry args={[1.18, 0.50]} /><meshBasicMaterial map={signs.leftOndol} transparent /></mesh></Billboard>}
      </group>

      {/* 4. 우측 온돌 마루 (유아 플레이매트 · 레고 미끄럼틀 · 흔들목마 · 레고 블록 · 동화책장) */}
      <group position={[0, 0.08, 0]}>
        <RoundedBox args={[3.4, 0.025, 3.6]} position={[2.4, 0.012, -0.55]} radius={0.015} receiveShadow><meshPhysicalMaterial map={folderMatTex} roughness={0.22} clearcoat={0.65} /></RoundedBox>
        {[-1.55, -0.55, 0.45].map((rz, rIdx) =>
          [1.75, 3.05].map((cx, cIdx) => {
            const colors = ['#F2CD37', '#F472B6', '#2ECC71', '#38BDF8', '#FE8A18', '#A78BFA'];
            return (
              <LegoCushionOndolSet
                key={`rm_${rIdx}_${cIdx}`}
                position={[cx, 0.02, rz]}
                cushionColor={colors[(rIdx * 2 + cIdx) % colors.length]}
                isSelected={seatedInfo && Math.hypot(seatedInfo.x - cx, seatedInfo.z - rz) < 0.3}
                onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); onSitOnMat({ x: cx, z: rz, rotY: Math.PI, rowLabel: `4F 우측 온돌마루 ${rIdx + 1}열 방석` }); }}
              />
            );
          })
        )}
        <LegoToddlerSlide4F position={[4.55, 0, -2.15]} rotationY={-Math.PI / 4} />
        <group position={[2.35, 0, 1.35]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><circleGeometry args={[0.92, 24]} /><meshPhysicalMaterial color="#FEF9C3" roughness={0.25} clearcoat={0.6} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}><circleGeometry args={[0.62, 20]} /><meshPhysicalMaterial color="#F472B6" roughness={0.25} clearcoat={0.6} /></mesh>
          {/* 레고 브릭 흔들목마 */}
          <group position={[-0.35, 0.02, 0.1]} rotation={[0, 0.5, 0]}>
            {[-0.10, 0.10].map((rx, i) => (<RoundedBox key={i} args={[0.035, 0.04, 0.54]} position={[rx, 0.03, 0]} radius={0.012}><meshPhysicalMaterial color="#FE8A18" {...ABS_PLASTIC} /></RoundedBox>))}
            <RoundedBox args={[0.14, 0.14, 0.32]} position={[0, 0.18, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#38BDF8" {...ABS_PLASTIC} /></RoundedBox>
            <RoundedBox args={[0.12, 0.18, 0.14]} position={[0, 0.31, 0.12]} rotation={[-0.25, 0, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#38BDF8" {...ABS_PLASTIC} /></RoundedBox>
          </group>
          {/* 바닥 놀이용 2×2 레고 브릭 3개 */}
          {[
            [0.32, 0.05, 0.22, '#D01012', 0.3],
            [0.44, 0.05, -0.10, '#F2CD37', -0.4],
            [0.18, 0.05, -0.32, '#2ECC71', 0.8]
          ].map(([bx, by, bz, col, rot], bi) => (
            <RoundedBox key={bi} args={[0.14, 0.09, 0.14]} position={[bx, by, bz]} rotation={[0, rot, 0]} radius={0.012} castShadow>
              <meshPhysicalMaterial color={col} {...ABS_PLASTIC} />
            </RoundedBox>
          ))}
        </group>

        {/* 동쪽 벽면 유아 그림책장 */}
        <group position={[5.65, 0, -0.4]}>
          <RoundedBox args={[0.42, 1.05, 2.25]} position={[0, 0.525, 0]} radius={0.02} castShadow receiveShadow><meshPhysicalMaterial map={oakTex} {...ABS_PLASTIC} /></RoundedBox>
          <mesh position={[-0.215, 0.54, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[2.10, 0.92]} />
            <meshStandardMaterial map={kidsBooksTex} roughness={0.3} />
          </mesh>
        </group>
        <BotanicalMultiLeafPlant position={[5.45, 0, -3.15]} variant="ficus_tree" scale={0.85} />
        {showRoomSigns && <Billboard position={[3.0, 1.55, 0.2]}><mesh><planeGeometry args={[1.18, 0.50]} /><meshBasicMaterial map={signs.rightOndol} transparent /></mesh></Billboard>}
      </group>

      {/* 5. 우측 하단 기저귀 교환대 & GLB 화장실 */}
      <group position={[4.15, 0, 3.85]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow><planeGeometry args={[3.9, 3.2]} /><meshPhysicalMaterial map={greyRestroomTileTex} roughness={0.18} clearcoat={0.78} /></mesh>

        {/* 기저귀 교환대 + GLB 세면대 & 밝은 거울 */}
        <group position={[-0.45, 0, -1.22]}>
          <RoundedBox args={[0.92, 0.76, 0.58]} position={[-0.55, 0.38, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#FEF9C3" {...ABS_PLASTIC} /></RoundedBox>
          <RoundedBox args={[0.84, 0.08, 0.52]} position={[-0.55, 0.80, 0]} radius={0.025}><meshPhysicalMaterial color="#FBCFE8" {...ABS_PLASTIC} /></RoundedBox>
          <RoundedBox args={[0.18, 0.07, 0.12]} position={[-0.82, 0.86, -0.1]} radius={0.015}><meshPhysicalMaterial color="#38BDF8" {...ABS_PLASTIC} /></RoundedBox>

          <group position={[0.68, 0, 0]}>
            <SafeLegoGlb url="/models/lego_restroom_sink.glb" scale={0.95} />
            <mesh position={[0, 1.26, 0.175]}>
              <planeGeometry args={[0.78, 0.72]} />
              <meshBasicMaterial map={mirrorTex} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>

        {[-0.45, 0.55].map((bz, bi) => (
          <group key={bi} position={[1.15, 0, bz]}>
            <RoundedBox args={[1.15, 1.58, 0.04]} position={[0, 0.79, -0.46]} radius={0.015} castShadow><meshPhysicalMaterial color="#C8BFA8" {...ABS_PLASTIC} /></RoundedBox>
            <group position={[-0.55, 0.78, 0.05]} rotation={[0, 0.32, 0]}>
              <RoundedBox args={[0.04, 1.52, 0.72]} radius={0.015} castShadow><meshPhysicalMaterial color="#FAF8F5" {...ABS_PLASTIC} /></RoundedBox>
              <RoundedBox args={[0.045, 0.10, 0.725]} position={[0, -0.05, 0]} radius={0.005}><meshPhysicalMaterial color="#CBD5E1" metalness={0.75} roughness={0.18} /></RoundedBox>
            </group>
            <SafeLegoGlb url="/models/lego_toilet.glb" position={[0.20, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={0.92} />
          </group>
        ))}

        <SafeLegoGlb url="/models/lego_hand_dryer.glb" position={[-1.82, 1.05, 0.85]} rotation={[0, Math.PI / 2, 0]} scale={0.95} />

        <RoundedBox args={[3.9, 1.22, 0.16]} position={[0, 0.61, -1.6]} radius={0.015}><meshPhysicalMaterial color="#F4F6F8" {...ABS_PLASTIC} /></RoundedBox>
        <RoundedBox args={[0.16, 1.22, 0.9]} position={[-1.95, 0.61, -1.15]} radius={0.015}><meshPhysicalMaterial color="#F4F6F8" {...ABS_PLASTIC} /></RoundedBox>
        <RoundedBox args={[0.16, 1.22, 1.2]} position={[-1.95, 0.61, 0.95]} radius={0.015}><meshPhysicalMaterial color="#F4F6F8" {...ABS_PLASTIC} /></RoundedBox>
        {showRoomSigns && <Billboard position={[-0.6, 1.75, -1.5]}><mesh><planeGeometry args={[1.22, 0.52]} /><meshBasicMaterial map={signs.restroom} transparent /></mesh></Billboard>}
      </group>

      {/* 6. 계단실 · 엘리베이터 · 외벽 · ABS 스터드 */}
      <group position={[-4.5, 0, 3.95]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow><planeGeometry args={[3.4, 2.8]} /><meshPhysicalMaterial color="#CBD5E1" roughness={0.18} clearcoat={0.78} /></mesh>
        {Array.from({ length: 6 }).map((_, i) => (
          <RoundedBox key={`st4_${i}`} args={[0.32, 0.10 + i * 0.08, 1.2]} position={[0.65 - i * 0.30, (0.10 + i * 0.08) / 2, 0]} radius={0.015} castShadow onClick={(e) => { e.stopPropagation(); onSelectZone(ZONES_4F[1]); }}>
            <meshPhysicalMaterial color={i % 2 === 0 ? '#F4F6F8' : '#A0A5A9'} {...ABS_PLASTIC} />
          </RoundedBox>
        ))}
        <RoundedBox args={[2.2, 1.22, 0.16]} position={[-0.6, 0.61, -1.45]} radius={0.015}><meshPhysicalMaterial color="#F4F6F8" {...ABS_PLASTIC} /></RoundedBox>
        {showRoomSigns && <Billboard position={[0, 1.65, -0.5]}><mesh><planeGeometry args={[1.1, 0.48]} /><meshBasicMaterial map={signs.stairs} transparent /></mesh></Billboard>}
      </group>

      <AnimatedStainlessElevator4F position={[-0.2, 0, 5.25]} playerIdxRef={playerIdxRef} forceOpen={isElevatorModalOpen} onClickElevator={() => onSelectZone(ZONES_4F[0])} signTex={signs.elevator} showRoomSigns={showRoomSigns} />

      <SmartCutawayWall4F wallSide="west"><RoundedBox args={[0.24, 2.5, 11.6]} position={[-6.4, 1.25, 0.2]} radius={0.02}><meshPhysicalMaterial color="#F4F6F8" {...ABS_PLASTIC} /></RoundedBox></SmartCutawayWall4F>
      <SmartCutawayWall4F wallSide="east"><RoundedBox args={[0.24, 2.5, 11.6]} position={[6.2, 1.25, 0.2]} radius={0.02}><meshPhysicalMaterial color="#F4F6F8" {...ABS_PLASTIC} /></RoundedBox></SmartCutawayWall4F>

      <LegoStudGrid positions={wallTopStuds} color="#E2E8F0" radius={0.095} height={0.06} />
      <LegoStudGrid positions={interiorStuds} color="#CBD5E1" radius={0.075} height={0.05} />

      {/* 7. 성형 레고 미니피규어 NPC · 아기 피규어 · 원격 성도 · 홀리라이트 · 마커 */}
      {NPCS_4F.map((npc, idx) => {
        const sc = npc.isBaby ? 0.64 : 1.0;
        return (
          <group key={npc.id} position={[npc.x, npc.y || 0.08, npc.z]} scale={[sc, sc, sc]}>
            <SharedChibiAvatar
              position={[0, 0, 0]}
              patrolZ={npc.patrolZ ? [npc.patrolZ[0] - npc.z, npc.patrolZ[1] - npc.z] : null}
              rotationY={npc.rotY || 0}
              isSeated={Boolean(npc.seated)}
              emote={holyLightEvent && holyLightEvent.pastorName === npc.name ? 'bless' : null}
              gender={npc.gender}
              hairStyle={npc.hairStyle}
              isSkirt={Boolean(npc.isSkirt)}
              autoWave={Boolean(npc.autoWave)}
              shirtColor={npc.shirt}
              pantsColor={npc.pants}
              hairColor={npc.hair}
              speechBubbleText={idx === activeNpcChatIdx % NPCS_4F.length && npc.dialogues?.length > 0 ? `${npc.name}: ${npc.dialogues[activeNpcChatIdx % npc.dialogues.length]}` : null}
              seedOffset={idx * 1.5}
              onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); if (onSelectNpcForChat) onSelectNpcForChat(npc); }}
            />
          </group>
        );
      })}

      {(remotePeers || []).map((peer) => <RemoteMultiplayerAvatar4F key={peer.clientId} peer={peer} onClickPeer={onSelectRemotePeer} />)}
      {holyLightEvent && <HolyLightBeamEffect4F targetPos={holyLightEvent.targetPos} pastorName={holyLightEvent.pastorName} targetName={holyLightEvent.targetName} />}

      {ZONES_4F.map((z) => (
        <HologramMarker4F
          key={z.id}
          zone={z}
          isSelected={activeZoneId === z.id}
          onSelect={(sel) => {
            if (sel.isSeatZone && sel.seatTarget) onSitOnMat(sel.seatTarget);
            else if (sel.isTvZone && onOpenSermonTv) onOpenSermonTv();
            else if (sel.isBlessingZone && onSelectNpcForChat) onSelectNpcForChat(NPCS_4F[0]);
            else onSelectZone(sel);
          }}
        />
      ))}
    </group>
  );
}

// =====================================================================
// 8. 플레이어 컨트롤러 & 초기 카메라 세팅
// =====================================================================
function PlayerController4F({
  waypoints, playerIdxRef, seatedInfo, playerName, playerOffice, avatarConfig,
  emote, myChatBubble, controlsRef, followCamEnabled, onPositionUpdate
}) {
  const playerGroupRef = useRef();
  const wpIndexRef = useRef(0);
  const walkingRef = useRef(false);
  const [isWalkingState, setIsWalkingState] = useState(false);

  useEffect(() => { wpIndexRef.current = 0; }, [waypoints]);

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

    if (seatedInfo) {
      playerIdxRef.current = [seatedInfo.x, 0.08, seatedInfo.z];
      playerGroupRef.current.position.set(seatedInfo.x, 0.08, seatedInfo.z);
      playerGroupRef.current.rotation.y = seatedInfo.rotY ?? Math.PI;
      if (walkingRef.current) { walkingRef.current = false; setIsWalkingState(false); }
      if (followCamEnabled && controlsRef?.current) {
        controlsRef.current.target.lerp(new THREE.Vector3(seatedInfo.x, 0.85, seatedInfo.z - 0.5), delta * 4.5);
        controlsRef.current.update();
      }
      return;
    }

    if (!waypoints || waypoints.length === 0) return;
    const currentTarget = waypoints[Math.min(wpIndexRef.current, waypoints.length - 1)];
    if (!currentTarget) return;

    const [cx, , cz] = playerIdxRef.current;
    const [tx, tz] = currentTarget;
    const dx = tx - cx, dz = tz - cz, dist = Math.hypot(dx, dz);

    if (dist > 0.08) {
      const step = Math.min(dist, delta * 4.2);
      const [nx, nz] = resolveCollision4F(cx + (dx / dist) * step, cz + (dz / dist) * step);
      const ny = nz < 2.2 ? 0.08 : 0.0;
      const angle = Math.atan2(dx, dz);
      playerIdxRef.current = [nx, ny, nz];
      playerGroupRef.current.position.set(nx, ny, nz);
      playerGroupRef.current.rotation.y = angle;
      if (!walkingRef.current) { walkingRef.current = true; setIsWalkingState(true); }
      onPositionUpdate(nx, nz, angle);

      if (followCamEnabled && controlsRef?.current) {
        camera.position.x += (nx - cx) * 0.85;
        camera.position.z += (nz - cz) * 0.85;
        controlsRef.current.target.lerp(new THREE.Vector3(nx, 0.95, nz), delta * 6.0);
        controlsRef.current.update();
      }
    } else {
      if (wpIndexRef.current < waypoints.length - 1) wpIndexRef.current += 1;
      else if (walkingRef.current) { walkingRef.current = false; setIsWalkingState(false); }
    }
  });

  return (
    <group ref={playerGroupRef} position={[-2.25, 0.08, 0.45]} rotation={[0, Math.PI, 0]}>
      <SharedChibiAvatar
        position={[0, 0, 0]}
        rotationY={0}
        gender={avatarConfig.gender}
        hairStyle={avatarConfig.hairStyle}
        isSkirt={Boolean(avatarConfig.isSkirt)}
        hasSunglasses={Boolean(avatarConfig.hasSunglasses)}
        isWalking={isWalkingState}
        isSeated={Boolean(seatedInfo)}
        emote={emote === 'lullaby' ? 'pray' : emote}
        shirtColor={avatarConfig.shirtColor}
        pantsColor={avatarConfig.pantsColor}
        hairColor={avatarConfig.hairColor}
        nameTagTexture={nameTagTex}
        speechBubbleText={myChatBubble ? `${playerName}: ${myChatBubble}` : null}
      />
    </group>
  );
}

function InitialCameraSetup4F({ controlsRef }) {
  const { camera, size } = useThree();
  const initRef = useRef(false);
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    const isMobile = size.width < 640;
    camera.position.set(0, isMobile ? 13.8 : 10.8, isMobile ? 12.8 : 10.6);
    camera.fov = isMobile ? 42 : 36;
    camera.updateProjectionMatrix();
    if (controlsRef.current) { controlsRef.current.target.set(0, 0.5, 0.0); controlsRef.current.update(); }
  }, [size.width, camera, controlsRef]);
  return null;
}

// =====================================================================
// 9. 메인 MediaParents4F (2F·3F 통일 슬림 HUD + 스튜디오 HDRI)
// =====================================================================
export default function MediaParents4F({ setActiveScreen, onChangeFloor, onExitHome }) {
  const authUser = useAppStore((state) => state.authUser);
  const dailyData = useAppStore((state) => state.dailyData);
  const isMobile = useMemo(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false), []);
  const playerName = authUser?.name || localStorage.getItem('login_user_name') || '정신동';
  const playerOffice = authUser?.office || localStorage.getItem('login_user_office') || '성도';
  const canPlayerBless = isAuthorizedPastor(playerName, playerOffice);

  const clientIdRef = useRef(`peer4f_${playerName}_${Math.random().toString(36).slice(2, 8)}`);
  const controlsRef = useRef();
  const minimapRef = useRef(null);
  const playerIdxRef = useRef([-2.25, 0.08, 0.45]);
  const playerRotRef = useRef(Math.PI);
  const channelRef = useRef(null);
  const lastSyncTimeRef = useRef(0);

  const [avatarConfig] = useState(() => {
    try { const saved = localStorage.getItem('gtc_metaverse_avatar_v1'); return saved ? { ...DEFAULT_AVATAR_CONFIG, ...JSON.parse(saved) } : DEFAULT_AVATAR_CONFIG; }
    catch { return DEFAULT_AVATAR_CONFIG; }
  });

  const initialSermon = useMemo(() => getSyncedSermonVideo(dailyData), [dailyData]);
  const initialPraise = useMemo(() => getSyncedPraiseVideo(dailyData), [dailyData]);

  const [waypoints, setWaypoints] = useState([[-2.25, 0.45]]);
  const [seatedInfo, setSeatedInfo] = useState({ x: -2.25, z: 0.45, rotY: Math.PI, rowLabel: '4F 좌측 온돌 마루 예배석' });
  const [activeZone, setActiveZone] = useState(ZONES_4F[2]);
  const [modalZone, setModalZone] = useState(null);
  const [emote, setEmote] = useState(null);
  const [myChatBubble, setMyChatBubble] = useState('');
  const [quickChatInput, setQuickChatInput] = useState('');
  const [followCamEnabled, setFollowCamEnabled] = useState(true);

  const [remotePeers, setRemotePeers] = useState([]);
  const [selectedRemotePeer, setSelectedRemotePeer] = useState(null);
  const [holyLightEvent, setHolyLightEvent] = useState(null);
  const [selectedChatNpc, setSelectedChatNpc] = useState(null);
  const [chatReplyText, setChatReplyText] = useState('');

  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState(false);
  const [showRoomSigns, setShowRoomSigns] = useState(false);
  const [isBottomBarExpanded, setIsBottomBarExpanded] = useState(false);

  const [mediaMode, setMediaMode] = useState('sermon');
  const [sermonVideo, setSermonVideo] = useState(initialSermon);
  const [praiseVideo, setPraiseVideo] = useState(initialPraise);
  const [isScreenPlaying, setIsScreenPlaying] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [editUrlInput, setEditUrlInput] = useState('');
  const [editTitleInput, setEditTitleInput] = useState('');

  useEffect(() => {
    const syncLatestWorshipVideo = () => { setSermonVideo(getSyncedSermonVideo(dailyData)); setPraiseVideo(getSyncedPraiseVideo(dailyData)); };
    syncLatestWorshipVideo();
    window.addEventListener('storage', syncLatestWorshipVideo);
    return () => window.removeEventListener('storage', syncLatestWorshipVideo);
  }, [dailyData]);

  const [activeNpcChatIdx, setActiveNpcChatIdx] = useState(0);
  useEffect(() => { const timer = setInterval(() => setActiveNpcChatIdx((prev) => (prev + 1) % NPCS_4F.length), 4200); return () => clearInterval(timer); }, []);

  const broadcastMyState = useCallback((override = {}) => {
    if (!channelRef.current) return;
    const [px, , pz] = playerIdxRef.current;
    channelRef.current.track({
      clientId: clientIdRef.current, name: playerName, office: playerOffice,
      x: Number(px.toFixed(2)), z: Number(pz.toFixed(2)), rotY: Number((playerRotRef.current || 0).toFixed(2)),
      seated: Boolean(seatedInfo), emote: override.emote !== undefined ? override.emote : emote,
      chatMsg: override.chatMsg !== undefined ? override.chatMsg : myChatBubble, avatar: avatarConfig, ts: Date.now()
    }).catch(() => {});
  }, [playerName, playerOffice, seatedInfo, emote, myChatBubble, avatarConfig]);

  useEffect(() => {
    if (!supabase) return;
    const channel = supabase.channel('metaverse_parents_4f', { config: { presence: { key: clientIdRef.current } } });
    channelRef.current = channel;
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const peers = [];
        Object.keys(state).forEach((key) => { if (key !== clientIdRef.current && state[key]?.length) peers.push(state[key][state[key].length - 1]); });
        setRemotePeers(peers);
      })
      .on('broadcast', { event: 'holy_blessing_4f' }, ({ payload }) => {
        if (!payload) return;
        playHolyBlessingSound();
        setHolyLightEvent(payload);
        setTimeout(() => setHolyLightEvent(null), 7000);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          const [px, , pz] = playerIdxRef.current;
          await channel.track({ clientId: clientIdRef.current, name: playerName, office: playerOffice, x: px, z: pz, rotY: Math.PI, seated: true, emote: null, chatMsg: '', avatar: avatarConfig, ts: Date.now() });
        }
      });
    return () => { supabase.removeChannel(channel); channelRef.current = null; };
  }, [playerName, playerOffice, avatarConfig]);

  const triggerSocialAction = useCallback((emoteType, chatText = '') => {
    setEmote(emoteType);
    if (chatText) setMyChatBubble(chatText);
    broadcastMyState({ emote: emoteType, chatMsg: chatText });
    setTimeout(() => { setEmote(null); broadcastMyState({ emote: null, chatMsg: chatText }); }, 4000);
    if (chatText) setTimeout(() => { setMyChatBubble(''); broadcastMyState({ emote: null, chatMsg: '' }); }, 5500);
  }, [broadcastMyState]);

  const triggerHolyBenediction4F = useCallback((pastorDisplayName, targetDisplayName, targetCoords) => {
    const eventPayload = { pastorName: pastorDisplayName, targetName: targetDisplayName, targetPos: targetCoords || [playerIdxRef.current[0], 0.08, playerIdxRef.current[2]], ts: Date.now() };
    playHolyBlessingSound();
    setHolyLightEvent(eventPayload);
    triggerSocialAction('pray', `아멘! ${pastorDisplayName}의 자녀·가정 축도를 감사히 받습니다`);
    channelRef.current?.send({ type: 'broadcast', event: 'holy_blessing_4f', payload: eventPayload }).catch(() => {});
    setTimeout(() => setHolyLightEvent(null), 7000);
  }, [triggerSocialAction]);

  const handleSitOnMat = useCallback((seatData) => {
    setSeatedInfo(seatData); setWaypoints([[seatData.x, seatData.z]]); setIsScreenPlaying(true);
    setTimeout(() => broadcastMyState(), 100);
  }, [broadcastMyState]);

  const handleStandUp = useCallback(() => { setSeatedInfo(null); setIsScreenPlaying(false); setTimeout(() => broadcastMyState(), 100); }, [broadcastMyState]);

  const handleWalkTo = useCallback((tx, tz) => {
    if (seatedInfo) setSeatedInfo(null);
    const [sx, , sz] = playerIdxRef.current;
    setWaypoints(computeSmartPath4F(sx, sz, tx, tz));
  }, [seatedInfo]);

  const handleSelectNpcForChat = useCallback((npc) => {
    setChatReplyText((npc.dialogues && npc.dialogues[0]) || '할렐루야! 4층 온돌 자모실에서 함께 예배드리게 되어 반갑습니다');
    setSelectedChatNpc(npc);
    triggerSocialAction('wave');
  }, [triggerSocialAction]);

  useEffect(() => {
    if (!isMenuDrawerOpen) return;
    const mini = minimapRef.current; if (!mini) return;
    const ctx = mini.getContext('2d'); const w = mini.width, h = mini.height;
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#1E2026'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0284C7'; ctx.fillRect(8, 6, w - 16, 8);
    ctx.fillStyle = '#F3DFC1'; ctx.fillRect(8, 16, 44, 46); ctx.fillRect(56, 16, 48, 46);
    ctx.fillStyle = '#475569'; ctx.fillRect(8, 66, 28, 22);
    ctx.fillStyle = '#10B981'; ctx.fillRect(40, 74, 24, 14);
    ctx.fillStyle = '#6366F1'; ctx.fillRect(68, 66, 36, 22);
    const [cx, , cz] = playerIdxRef.current;
    ctx.beginPath(); ctx.arc(((cx + 6.5) / 13.0) * w, ((cz + 4.5) / 10.5) * h, 4.2, 0, Math.PI * 2);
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
    const found = ZONES_4F.find((z) => Math.hypot(px - z.pos[0], pz - z.pos[2]) < 1.35) || null;
    setActiveZone((prev) => (prev?.id === found?.id ? prev : found));
    const now = Date.now();
    if (now - lastSyncTimeRef.current > 200) { lastSyncTimeRef.current = now; broadcastMyState(); }
  }, [broadcastMyState]);

  const activeMedia = mediaMode === 'praise' ? praiseVideo : sermonVideo;
  const darkPillStyle = { backgroundColor: 'rgba(24, 24, 27, 0.90)', color: '#FFFFFF', borderColor: 'rgba(255, 255, 255, 0.16)' };

  return (
    <div translate="no" style={{ backgroundColor: '#ECEFF4' }} className="notranslate w-full h-full relative overflow-hidden select-none font-sans">
      {/* 1. 슬림 상단 HUD */}
      <header className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <button type="button" onClick={onExitHome} style={darkPillStyle} className="h-8 px-3 rounded-xl backdrop-blur-md border shadow-lg text-xs font-black flex items-center gap-2 pointer-events-auto cursor-pointer whitespace-nowrap shrink-0">
          <span>◀ 4F LEGO 자모실</span>
          <span className="flex items-center gap-1 text-[10.5px] text-emerald-300 border-l border-white/15 pl-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            {remotePeers.length + 1}명
          </span>
        </button>

        <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
          <button type="button" onClick={() => setIsScreenPlaying((p) => !p)} className="h-8 px-2.5 rounded-xl bg-amber-400 text-stone-950 shadow-lg text-[11px] font-black cursor-pointer whitespace-nowrap">
            {isScreenPlaying ? 'TV 닫기' : '중계 TV'}
          </button>
          <button type="button" onClick={() => setIsMenuDrawerOpen((p) => !p)} style={darkPillStyle} className="h-8 px-3 rounded-xl backdrop-blur-md border shadow-lg text-[11.5px] font-black cursor-pointer whitespace-nowrap">
            {isMenuDrawerOpen ? '닫기' : '메뉴'}
          </button>
        </div>
      </header>

      {/* 2. 통합 메뉴 드로어 */}
      {isMenuDrawerOpen && (
        <div onClick={() => setIsMenuDrawerOpen(false)} className="fixed inset-0 z-30 bg-black/30 backdrop-blur-[1px] flex justify-end pt-12 pr-2.5">
          <div onClick={(e) => e.stopPropagation()} style={darkPillStyle} className="w-[252px] max-h-[80vh] backdrop-blur-xl rounded-2xl border shadow-2xl p-3 space-y-2.5 overflow-y-auto hide-scrollbar">
            <div className="flex justify-center"><canvas ref={minimapRef} width={114} height={94} className="rounded-xl border border-white/10" /></div>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); triggerHolyBenediction4F('최수경 목사님', playerName, playerIdxRef.current); }} className="py-2 px-2 rounded-xl bg-purple-600 text-white text-[11px] font-black cursor-pointer">자녀 축도</button>
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); if (onChangeFloor) onChangeFloor('3F'); }} className="py-2 px-2 rounded-xl bg-amber-400 text-stone-950 text-[11px] font-black cursor-pointer">3F 본당</button>
              <button type="button" onClick={() => setFollowCamEnabled((p) => !p)} className={`py-2 px-2 rounded-xl text-[11px] font-bold cursor-pointer ${followCamEnabled ? 'bg-sky-500 text-stone-950' : 'bg-white/10 text-white'}`}>{followCamEnabled ? '추적뷰 ON' : '자유 시점'}</button>
              <button type="button" onClick={() => setShowRoomSigns((p) => !p)} className={`py-2 px-2 rounded-xl text-[11px] font-bold cursor-pointer ${showRoomSigns ? 'bg-blue-600 text-white' : 'bg-white/10 text-zinc-300'}`}>{showRoomSigns ? '간판 ON' : '간판 OFF'}</button>
            </div>
            <div className="border-t border-white/10 pt-2 space-y-1">
              <span className="text-[10px] font-bold text-zinc-400 block">4층 7대 구역 이동</span>
              {ZONES_4F.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    if (z.isSeatZone && z.seatTarget) handleSitOnMat(z.seatTarget);
                    else if (z.isTvZone) setIsScreenPlaying(true);
                    else if (z.isBlessingZone) { handleWalkTo(z.pos[0], z.pos[2]); setSelectedChatNpc(NPCS_4F[0]); setChatReplyText(NPCS_4F[0].dialogues[0]); }
                    else { const dest = z.roomTarget || [z.pos[0], z.pos[2]]; handleWalkTo(dest[0], dest[1]); setActiveZone(z); setModalZone(z); }
                    setIsMenuDrawerOpen(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-emerald-600/40 text-left text-[11px] font-bold text-white truncate cursor-pointer"
                >
                  {z.badge}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. 중계 TV 플레이어 */}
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
            <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${activeMedia.id}?autoplay=1&rel=0&playsinline=1`} title="4F Live TV" frameBorder="0" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        </div>
      )}

      {/* 4. 하단 접이식 미니 바 */}
      <div className="absolute bottom-2.5 left-2.5 z-20 flex flex-col gap-1.5 max-w-[calc(100vw-20px)] sm:max-w-[440px]">
        {isBottomBarExpanded ? (
          <div style={darkPillStyle} className="p-2 rounded-2xl backdrop-blur-md border shadow-2xl space-y-1.5">
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
              {[
                { label: '어르기', emote: 'lullaby', msg: '우리 아기 착하지~ 토닥토닥' },
                { label: '율동', emote: 'dance', msg: '짝짝꿍 기쁨으로 찬양 율동해요!' },
                { label: '기도', emote: 'pray', msg: '우리 자녀들이 믿음으로 자라나게 하소서' },
                { label: '인사', emote: 'wave', msg: '집사님 반갑습니다!' }
              ].map((act, idx) => (
                <button key={idx} type="button" onClick={() => triggerSocialAction(act.emote, act.msg)} className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-amber-500/30 text-[11px] font-bold text-white whitespace-nowrap cursor-pointer">
                  {act.label}
                </button>
              ))}
              {seatedInfo && <button type="button" onClick={handleStandUp} className="px-2.5 py-1 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black whitespace-nowrap cursor-pointer">일어나기</button>}
              <button type="button" onClick={() => setIsBottomBarExpanded(false)} className="ml-auto px-2 py-1 rounded-full bg-white/10 text-zinc-300 text-[11px] font-bold cursor-pointer shrink-0">접기</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); if (!quickChatInput.trim()) return; triggerSocialAction('wave', quickChatInput.trim()); setQuickChatInput(''); }} className="flex items-center gap-1.5">
              <input type="text" value={quickChatInput} onChange={(e) => setQuickChatInput(e.target.value)} placeholder="말풍선 대화 입력..." className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white/10 text-xs text-white outline-none placeholder:text-zinc-400" />
              <button type="submit" className="px-3 py-1.5 rounded-xl bg-amber-400 text-stone-950 text-[11px] font-black cursor-pointer shrink-0">전송</button>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setIsBottomBarExpanded(true)} style={darkPillStyle} className="h-9 px-3.5 rounded-full backdrop-blur-md border shadow-xl text-xs font-black cursor-pointer whitespace-nowrap">채팅 · 모션</button>
            {seatedInfo && <button type="button" onClick={handleStandUp} className="h-9 px-3 rounded-full bg-amber-400 text-stone-950 shadow-xl text-xs font-black cursor-pointer whitespace-nowrap">일어나기</button>}
          </div>
        )}
      </div>

      {/* 5. 스튜디오 HDRI 유광 반사 + 선명 2x DPR 3D 캔버스 */}
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
      >
        <color attach="background" args={['#E9EDF2']} />
        <PerspectiveCamera makeDefault position={[0, 10.8, 10.6]} fov={36} near={0.1} far={220} />
        <InitialCameraSetup4F controlsRef={controlsRef} />

        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.4} position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[22, 22, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.7} position={[-12, 6, 10]} rotation={[0, Math.PI / 4, 0]} scale={[14, 10, 1]} color="#FFF7E6" />
          <Lightformer form="rect" intensity={1.3} position={[12, 4, -8]} rotation={[0, -Math.PI / 3, 0]} scale={[14, 10, 1]} color="#E0F2FE" />
        </Environment>

        <ambientLight intensity={0.74} color="#FFFFFF" />
        <hemisphereLight args={['#FFFDF7', '#CBD5E1', 0.65]} />
        <directionalLight position={[-6, 14, 10]} intensity={1.55} color="#FFF8EB" castShadow shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0005} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} onClick={(e) => { e.stopPropagation(); handleWalkTo(e.point.x, e.point.z); }}>
          <planeGeometry args={[14.2, 13.4]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>

        <FourFloorMasterpieceDiorama
          activeZoneId={activeZone?.id}
          onSelectZone={(z) => { const dest = z.roomTarget || [z.pos[0], z.pos[2]]; handleWalkTo(dest[0], dest[1]); setModalZone(z); }}
          seatedInfo={seatedInfo}
          onSitOnMat={handleSitOnMat}
          onOpenSermonTv={() => setIsScreenPlaying(true)}
          onSelectNpcForChat={handleSelectNpcForChat}
          sermonTitle={sermonVideo.title}
          activeNpcChatIdx={activeNpcChatIdx}
          showRoomSigns={showRoomSigns}
          playerIdxRef={playerIdxRef}
          isElevatorModalOpen={Boolean(modalZone?.isElevator)}
          remotePeers={remotePeers}
          onSelectRemotePeer={(peer) => setSelectedRemotePeer(peer)}
          holyLightEvent={holyLightEvent}
        />

        <PlayerController4F
          waypoints={waypoints}
          playerIdxRef={playerIdxRef}
          seatedInfo={seatedInfo}
          playerName={playerName}
          playerOffice={playerOffice}
          avatarConfig={avatarConfig}
          emote={emote}
          myChatBubble={myChatBubble}
          controlsRef={controlsRef}
          followCamEnabled={followCamEnabled}
          onPositionUpdate={handlePositionUpdate}
        />

        {!isMobile && <ContactShadows frames={1} resolution={256} position={[0, -0.35, 0]} opacity={0.34} scale={24} blur={1.8} far={4} />}
        <OrbitControls ref={controlsRef} enableRotate={true} enablePan={true} enableZoom={true} screenSpacePanning={true} enableDamping={true} dampingFactor={0.07} minDistance={2.5} maxDistance={32} maxPolarAngle={Math.PI / 2.02} />
      </Canvas>

      {/* 6~9. 원격 성도 · NPC 대화 · 유튜브 링크 · 엘리베이터 층 이동 모달 */}
      {selectedRemotePeer && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setSelectedRemotePeer(null)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-sm border border-pink-500/40 rounded-3xl p-5 shadow-2xl space-y-3.5 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div><span className="text-[10px] font-bold text-pink-400 block">4층 온돌 자모실 성도 교제</span><h3 className="text-base font-black">{selectedRemotePeer.name} ({selectedRemotePeer.office || '성도'})</h3></div>
              <button type="button" onClick={() => setSelectedRemotePeer(null)} className="text-xs font-bold text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { triggerSocialAction('lullaby', `${selectedRemotePeer.name}님! 아기가 정말 사랑스러워요`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-pink-500/20 border border-pink-500/40 text-xs font-black text-pink-200 cursor-pointer">아기 축복</button>
              <button type="button" onClick={() => { triggerSocialAction('wave', `${selectedRemotePeer.name}님 반갑습니다!`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-white/10 text-xs font-bold cursor-pointer">인사하기</button>
              <button type="button" onClick={() => { triggerSocialAction('pray', `${selectedRemotePeer.name}님 가정을 위해 기도합니다`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-white/10 text-xs font-bold cursor-pointer">중보기도</button>
              <button type="button" onClick={() => { triggerSocialAction('dance', `${selectedRemotePeer.name}님과 신나는 율동!`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-white/10 text-xs font-bold cursor-pointer">함께 율동</button>
            </div>
            {canPlayerBless && (
              <button type="button" onClick={() => { triggerHolyBenediction4F(`${playerName} 목사님`, selectedRemotePeer.name, [selectedRemotePeer.x || -2.25, 0.08, selectedRemotePeer.z || 0.45]); setSelectedRemotePeer(null); }} style={{ backgroundColor: '#F59E0B', color: '#030712' }} className="w-full py-3 rounded-2xl font-black text-xs cursor-pointer">
                [{selectedRemotePeer.name}] 가정에 축도 내리기
              </button>
            )}
          </div>
        </div>
      )}

      {selectedChatNpc && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-3 sm:p-4" onClick={() => setSelectedChatNpc(null)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-emerald-500/40 rounded-3xl p-5 shadow-2xl space-y-3.5 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div><span className="text-[10.5px] font-bold text-emerald-400 block">{selectedChatNpc.role}</span><h3 className="text-sm sm:text-base font-black">{selectedChatNpc.name}</h3></div>
              <button type="button" onClick={() => setSelectedChatNpc(null)} className="text-xs font-bold text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs leading-relaxed text-emerald-100">"{chatReplyText}"</div>
            {selectedChatNpc.canBless && (
              <button type="button" onClick={() => { const pn = selectedChatNpc.name; setSelectedChatNpc(null); triggerHolyBenediction4F(pn, playerName, playerIdxRef.current); }} style={{ backgroundColor: '#F59E0B', color: '#030712' }} className="w-full py-3 rounded-2xl font-black text-xs cursor-pointer">
                [{selectedChatNpc.name}]께 자녀·가정 축도 받기
              </button>
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => { handleSitOnMat({ x: selectedChatNpc.x < 0 ? -2.25 : 3.05, z: 0.45, rotY: Math.PI, rowLabel: `${selectedChatNpc.name} 옆 온돌석` }); setSelectedChatNpc(null); }} className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-stone-950 font-black text-xs cursor-pointer">옆 온돌석 앉기</button>
              <button type="button" onClick={() => { setSelectedChatNpc(null); setIsScreenPlaying(true); }} className="py-2.5 px-3 rounded-xl bg-amber-500 text-stone-950 font-black text-xs cursor-pointer">TV 켜기</button>
            </div>
          </div>
        </div>
      )}

      {showVideoModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setShowVideoModal(false)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-white/20 rounded-3xl p-5 shadow-2xl space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-sm font-black text-amber-300">{mediaMode === 'praise' ? '찬양 중계 링크 설정' : '설교 중계 링크 설정'}</span>
              <button type="button" onClick={() => setShowVideoModal(false)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <input type="text" value={editTitleInput} onChange={(e) => setEditTitleInput(e.target.value)} placeholder="영상 제목" className="w-full px-3 py-2 rounded-xl bg-black border border-white/20 text-xs text-white outline-none" />
            <input type="text" value={editUrlInput} onChange={(e) => setEditUrlInput(e.target.value)} placeholder="https://youtu.be/..." className="w-full px-3 py-2 rounded-xl bg-black border border-white/20 text-xs text-white outline-none" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowVideoModal(false)} className="flex-1 py-2.5 rounded-xl bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer">취소</button>
              <button type="button" onClick={handleSaveYoutubeLink} className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-stone-950 font-black text-xs cursor-pointer">연동하기</button>
            </div>
          </div>
        </div>
      )}

      {modalZone && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setModalZone(null)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-white/20 rounded-3xl p-5 shadow-2xl space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-stone-950 font-black text-xs">{modalZone.badge}</span>
              <button type="button" onClick={() => setModalZone(null)} className="text-xs font-bold text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <h3 className="text-base font-black">{modalZone.title}</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">{modalZone.desc}</p>
            {modalZone.isElevator && onChangeFloor && (
              <div className="space-y-1.5 pt-1">
                {[
                  { fl: '1F', label: '1F LEGO 메인 로비 & 필로티 주차장' },
                  { fl: '2F', label: '2F LEGO 북카페 · 목양실 · 사무실' },
                  { fl: '3F', label: '3F LEGO 대예배당 본당' },
                  { fl: '4F', label: '4F LEGO 영유아 예배실 · 온돌 자모실 (현재)' },
                  { fl: '5F', label: '5F LEGO 소예배·찬양홀 · 조리실 · 댄스실' },
                  { fl: '6F', label: '6F 다음세대 교육관 · 새가족반' },
                  { fl: '7F', label: '7F LEGO 좋은나무 브릭월드' }
                ].map((item) => (
                  <button key={item.fl} type="button" onClick={() => { setModalZone(null); onChangeFloor(item.fl); }} className="w-full p-2.5 rounded-xl bg-white/10 hover:bg-emerald-600 text-left text-xs font-black flex justify-between cursor-pointer">
                    <span>{item.label}</span><span>이동 ➔</span>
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