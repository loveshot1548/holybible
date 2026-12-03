// src/metaverse/CafeOffice2F.js
// 2F LEGO Modular Cafe · Pastor Office · Admin Office (ABS Clearcoat PBR · 512px Textures · Sculpted Minifigure Sync · Crisp 2x DPR)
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

// =====================================================================
// 사운드 엔진 (카페 BGM · 엘리베이터 · 축도 · 타이핑 · 레고 스냅)
// =====================================================================
let sharedAudio2F = null;
function getAudio2F() {
  if (typeof window === 'undefined') return null;
  if (!sharedAudio2F) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) sharedAudio2F = new AudioCtx();
  }
  if (sharedAudio2F && sharedAudio2F.state === 'suspended') {
    sharedAudio2F.resume().catch(() => {});
  }
  return sharedAudio2F;
}

const playLegoSnapSound = () => {
  try {
    const ctx = getAudio2F();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.045);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.055);
  } catch (_) {}
};

let bgmInterval2F = null;
const toggleCafeBgm2F = (play) => {
  if (!play) {
    if (bgmInterval2F) clearInterval(bgmInterval2F);
    bgmInterval2F = null;
    return;
  }
  const ctx = getAudio2F();
  if (!ctx) return;
  const melody = [392.0, 440.0, 493.88, 523.25, 587.33, 523.25, 493.88, 440.0];
  let step = 0;
  if (bgmInterval2F) clearInterval(bgmInterval2F);
  bgmInterval2F = setInterval(() => {
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(melody[step % melody.length], now);
      gain.gain.setValueAtTime(0.036, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + 0.36);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.36);
      step++;
    } catch (_) {}
  }, 420);
};

const playElevatorDingSound = () => {
  try {
    const ctx = getAudio2F();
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
    const ctx = getAudio2F();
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

const playKeyboardClackSound = () => {
  try {
    const ctx = getAudio2F();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(850 + (i % 3) * 220, now + i * 0.055);
      gain.gain.setValueAtTime(0.02, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.035);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + 0.035);
    }
  } catch (_) {}
};

// =====================================================================
// 고해상도 512px 정품 LEGO ABS 모듈러 텍스처 생성기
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

function makeLegoTileTexture(baseHex = '#F4F6F8', altHex = '#E8EDF2', seamHex = '#CBD5E1', grid = 8) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = seamHex; ctx.fillRect(0, 0, w, h);
    const step = w / grid;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? baseHex : altHex;
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, 4);
      }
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

function makeBrushedSteelTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#CBD5E1'); grad.addColorStop(0.35, '#F8FAFC');
    grad.addColorStop(0.65, '#94A3B8'); grad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  }, 256, 256);
}

function makeCafeMenuBoardTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#18181B'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#F2CD37'; ctx.lineWidth = 10; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#F2CD37'; ctx.font = '900 32px serif'; ctx.textAlign = 'center';
    ctx.fillText('LEGO GOOD TREE COFFEE', w / 2, 54);
    ctx.font = 'bold 23px sans-serif'; ctx.textAlign = 'left';
    const items = [
      ['아메리카노 (Hot/Ice)', '2,000'],
      ['카페라떼 · 바닐라라떼', '2,500'],
      ['수제 자몽 · 레몬에이드', '3,000'],
      ['갓 구운 버터 스콘', '2,000']
    ];
    items.forEach(([name, price], i) => {
      ctx.fillStyle = '#F8FAFC'; ctx.fillText(name, 34, 110 + i * 44);
      ctx.fillStyle = '#F2CD37'; ctx.fillText(price, w - 110, 110 + i * 44);
    });
  }, 512, 288);
}

function makeClearGlassTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(138, 216, 245, 0.44)');
    grad.addColorStop(0.5, 'rgba(240, 249, 255, 0.20)');
    grad.addColorStop(1, 'rgba(138, 216, 245, 0.46)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  }, 256, 128);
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
// 2층 8대 인터랙션 존 · 물리 충돌 · 스마트 길찾기 · NPC 데이터
// =====================================================================
const ZONES_2F = [
  { id: 'zone_2f_elev', code: '01', subCode: '엘베', name: '2F 엘리베이터 홀', pos: [-0.2, 0, 4.3], isElevator: true, badge: '01 2F 엘리베이터', title: '2층 레고 스마트 엘리베이터', desc: '실버 브릭 자동문이 열리며 1층~7층으로 이동합니다.' },
  { id: 'zone_2f_stairs', code: '02', subCode: '계단', name: '좌측 하단 계단실', pos: [-2.4, 0, 4.1], isElevator: true, badge: '02 2F 계단실', title: '좌측 하단 연결 계단실', desc: '1층 로비나 3층 대예배당으로 이동할 수 있습니다.' },
  { id: 'zone_2f_office', code: '03', subCode: '사무실', name: '행정 사무실', pos: [-2.2, 0, 1.0], roomTarget: [-4.4, 1.0], isOfficeZone: true, badge: '03 행정 사무실', title: '교회 행정·교역자 사무실', desc: '듀얼모니터 PC 데스크, 대형 복합기, 서류 캐비닛, 냉온수기가 갖춰진 사역 지원실입니다.' },
  { id: 'zone_2f_glass_door', code: '04', subCode: '유리문', name: '카페 입구 유리문', pos: [-0.2, 0, -0.6], roomTarget: [-0.2, -2.2], badge: '04 카페 유리문', title: '북카페 양개 강화유리문', desc: '다가가면 양쪽 강화유리문이 자동으로 열립니다.' },
  { id: 'zone_2f_cafe_bar', code: '05', subCode: '카페바', name: '북카페 바리스타바', pos: [-2.6, 0, -2.8], badge: '05 북카페 바리스타바', title: '좋은나무 레고 스페셜티 북카페', desc: '에스프레소 머신, 베이커리 쇼케이스, POS 단말기, 자작나무 전구 트리가 갖춰져 있습니다.' },
  { id: 'zone_2f_cafe_table', code: '06', subCode: '카페좌석', name: '북카페 테이블석', pos: [1.6, 0, -2.8], seatTarget: { x: 1.6, z: -2.62, rotY: Math.PI, rowLabel: '2F 북카페 라운지석', withCoffee: true }, isSeatZone: true, badge: '06 북카페 테이블석', title: '북카페 라운지 테이블', desc: '의자를 클릭해 착석하면 성도님들과 티타임을 나눕니다.' },
  { id: 'zone_2f_pastor_room', code: '07', subCode: '목양실', name: '담임목사 목양실', pos: [2.0, 0, -0.2], roomTarget: [4.2, -0.2], isPastorRoomZone: true, badge: '07 담임목사 목양실', title: '이성현 담임목사님 목양실', desc: '레고 원목 서재와 성경·스탠드가 놓인 중역 데스크에서 축도와 1:1 면담을 진행합니다.' },
  { id: 'zone_2f_restrooms', code: '08', subCode: '화장실', name: '남·여 화장실', pos: [2.0, 0, 2.6], roomTarget: [4.2, 2.0], badge: '08 남·여 화장실', title: '2층 남·여 화장실', desc: '레고 센서 소변기, 큐비클 부스, 옐로우 세면대, 핸드드라이어가 완비되어 있습니다.' }
];

const SOLID_WALL_BOXES_2F = [
  { minX: -6.8, maxX: -1.40, minZ: -1.38, maxZ: -1.02 },
  { minX: 1.00, maxX: 6.8, minZ: -1.38, maxZ: -1.02 },
  { minX: -3.22, maxX: -2.78, minZ: -1.2, maxZ: 0.35 },
  { minX: -3.22, maxX: -2.78, minZ: 1.55, maxZ: 2.65 },
  { minX: -6.8, maxX: -3.0, minZ: 2.42, maxZ: 2.78 },
  { minX: -2.8, maxX: -1.8, minZ: 4.5, maxZ: 6.2 },
  { minX: 2.58, maxX: 3.02, minZ: -1.2, maxZ: -0.65 },
  { minX: 2.58, maxX: 3.02, minZ: 0.35, maxZ: 1.45 },
  { minX: 2.58, maxX: 3.02, minZ: 2.45, maxZ: 3.75 },
  { minX: 2.58, maxX: 3.02, minZ: 4.75, maxZ: 6.2 },
  { minX: 2.8, maxX: 6.8, minZ: 0.68, maxZ: 1.02 },
  { minX: 2.8, maxX: 6.8, minZ: 2.92, maxZ: 3.28 },
  { minX: -6.2, maxX: -2.2, minZ: -4.9, maxZ: -3.4 },
  { minX: -1.8, maxX: 1.4, minZ: 5.0, maxZ: 6.5 }
];

function resolveCollision2F(nx, nz, radius = 0.26) {
  let x = Math.max(-6.1, Math.min(6.1, nx));
  let z = Math.max(-5.1, Math.min(4.8, nz));
  for (const box of SOLID_WALL_BOXES_2F) {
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

function getRoomDoorInfo2F(x, z) {
  if (z < -1.2) return { room: 'cafe', doorIn: [-0.2, -1.85], doorOut: [-0.2, -0.55] };
  if (x < -3.0 && z < 2.6) return { room: 'office', doorIn: [-3.65, 0.95], doorOut: [-2.2, 0.95] };
  if (x > 2.8) {
    if (z < 0.85) return { room: 'pastor', doorIn: [3.45, -0.15], doorOut: [2.0, -0.15] };
    if (z < 3.1) return { room: 'men_wc', doorIn: [3.45, 1.95], doorOut: [2.0, 1.95] };
    return { room: 'women_wc', doorIn: [3.45, 4.25], doorOut: [2.0, 4.25] };
  }
  return { room: 'hallway', doorIn: null, doorOut: null };
}

function computeSmartPath2F(sx, sz, rawEx, rawEz) {
  const [ex, ez] = resolveCollision2F(rawEx, rawEz);
  const startInfo = getRoomDoorInfo2F(sx, sz);
  const endInfo = getRoomDoorInfo2F(ex, ez);
  if (startInfo.room === endInfo.room) return [[ex, ez]];
  const waypoints = [];
  if (startInfo.room !== 'hallway') waypoints.push(startInfo.doorIn, startInfo.doorOut);
  if (endInfo.room !== 'hallway') waypoints.push([-0.2, endInfo.doorOut[1]], endInfo.doorOut, endInfo.doorIn);
  waypoints.push([ex, ez]);
  return waypoints;
}

const NPCS_2F = [
  { id: 'barista_2f', name: '김집사 (바리스타)', role: '2층 좋은나무 카페 매니저', isBarista: true, x: -4.35, y: 0, z: -4.52, rotY: 0, gender: 'female', hairStyle: 'f_bun', isSkirt: false, autoWave: true, shirt: '#18181B', pants: '#27272A', hair: '#1C1917', dialogues: ['할렐루야! 레고 스페셜티 에스프레소 바와 베이커리 쇼케이스에 오신 걸 환영해요', '저를 클릭해 커피를 주문하시면 따뜻한 아메리카노를 즐기실 수 있어요'] },
  { id: 'pastor_office_2f', name: '이성현 담임목사님 (목양실)', role: '담임목사 서재 · 축도 및 1:1 신앙 면담', isPastor: true, canBless: true, canCounsel: true, x: 5.88, y: 0, z: -0.34, rotY: -Math.PI / 2, seated: true, gender: 'male', hairStyle: 'm_classic', shirt: '#1E293B', pants: '#0F172A', hair: '#18181B', dialogues: ['사랑하는 성도님 반갑습니다! 목양실 서재에 찾아와 주셔서 참 기쁩니다', '저를 클릭하시면 축도 받기와 1:1 신앙 면담 신청을 하실 수 있습니다'] },
  { id: 'admin_staff_2f', name: '이간사 (행정사무실)', role: '교회 행정·재정·주보 담당', isOfficeStaff: true, x: -5.22, y: 0, z: -0.22, rotY: 0, seated: true, gender: 'female', hairStyle: 'f_long', isSkirt: true, shirt: '#0055BF', pants: '#E0F2FE', hair: '#27272A', dialogues: ['듀얼모니터 PC 데스크에서 이번 주일 주보를 편집하고 있어요!', '대형 복합기와 냉온수기도 깔끔하게 세팅되어 있습니다'] },
  { id: 'office_pastor_2f', name: '박전도사 (교역자실)', role: '교육·청년부 담당교역자', isOfficeStaff: true, x: -4.38, y: 0, z: 1.92, rotY: Math.PI, seated: true, gender: 'male', hairStyle: 'm_natural', shirt: '#4F46E5', pants: '#1E293B', hair: '#18181B', dialogues: ['주일 예배 찬양 악보와 청년부 설교 원고를 작성 중입니다!'] },
  { id: 'member_cafe_1', name: '박권사 (카페교제)', role: '여전도회 성도 · 커피 티타임', x: 0.85, y: 0, z: -3.2, rotY: Math.PI / 2, seated: true, gender: 'female', hairStyle: 'f_bob', isSkirt: true, shirt: '#EC4899', pants: '#FCE7F3', hair: '#5C3A21', dialogues: ['베이커리 디저트랑 아메리카노가 정말 일품이네요', '성도님도 옆자리에 앉으셔서 함께 말씀 나눔 해요!'] },
  { id: 'member_cafe_2', name: '정안수집사 (카페교제)', role: '남선교회 성도 · 커피 티타임', x: 2.35, y: 0, z: -3.2, rotY: -Math.PI / 2, seated: true, gender: 'male', hairStyle: 'm_crop', shirt: '#237841', pants: '#1E293B', hair: '#27272A', dialogues: ['목양실 레고 서재가 성경 주석서로 가득 차 있어서 정말 은혜롭네요'] },
  { id: 'walker_hall_2f', name: '최청년 (카페방문)', role: '청년부 성도', x: -0.2, y: 0, z: 1.5, patrolZ: [-0.4, 3.2], gender: 'male', hairStyle: 'm_slick', shirt: '#38BDF8', pants: '#334155', hair: '#18181B', dialogues: ['엘리베이터와 카페 유리문이 자동으로 열려서 이동하기 정말 편해요'] }
];

// =====================================================================
// 축도 홀리라이트 · 스마트 컷어웨이 · 홀로그램 마커 · 원격 성도 · 자동문
// =====================================================================
function HolyLightBeamEffect2F({ targetPos, pastorName, targetName }) {
  const beamRef = useRef(), ring1Ref = useRef(), ring2Ref = useRef(), particlesRef = useRef();

  const blessingBannerTex = useMemo(() => makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(120, 53, 15, 0.94)'); grad.addColorStop(0.5, 'rgba(217, 119, 6, 0.98)'); grad.addColorStop(1, 'rgba(120, 53, 15, 0.94)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(10, 10, w - 20, h - 20, 32); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#FEF08A'; ctx.stroke();
    ctx.fillStyle = '#FEF08A'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${pastorName || '이성현 담임목사님'}의 목양실 축도`, w / 2, 46);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 28px serif';
    ctx.fillText(`${targetName} 성도님에게 하나님의 은혜와 평강이`, w / 2, 88);
    ctx.fillText(`영원토록 함께 있을지어다! 아멘`, w / 2, 126);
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
    <group position={[targetPos[0], 0.05, targetPos[2]]}>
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
      <Billboard position={[0, 2.25, 0]}><mesh renderOrder={30}><planeGeometry args={[2.4, 0.62]} /><meshBasicMaterial map={blessingBannerTex} transparent depthTest={false} /></mesh></Billboard>
    </group>
  );
}

function SmartCutawayWall2F({ wallSide, minOpacity = 0.08, children }) {
  const groupRef = useRef();
  useFrame(({ camera }) => {
    if (!groupRef.current) return;
    let shouldFade = false;
    if (wallSide === 'south' && camera.position.z > 4.2) shouldFade = true;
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

function HologramMarker2F({ zone, isSelected, onSelect }) {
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
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}><ringGeometry args={[0.40, 0.50, 24]} /><meshBasicMaterial color="#34D399" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}><circleGeometry args={[0.40, 24]} /><meshBasicMaterial color="#10B981" transparent opacity={isSelected ? 0.45 : 0.22} /></mesh>
      <Billboard position={[0.06, 0.36, 0]}><mesh><planeGeometry args={[0.72, 0.42]} /><meshBasicMaterial map={badgeTex} transparent depthWrite={false} /></mesh></Billboard>
    </group>
  );
}

function RemoteMultiplayerAvatar2F({ peer, onClickPeer }) {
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
      position={[peer.x || -0.2, 0, peer.z || 2.2]}
      targetPosition={[peer.x || -0.2, 0, peer.z || 2.2]}
      rotationY={peer.rotY || 0}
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

function AnimatedCafeGlassDoubleDoor2F({ playerIdxRef, glassTex, onClickDoor }) {
  const leftDoorRef = useRef(), rightDoorRef = useRef();
  useFrame((_, delta) => {
    if (!leftDoorRef.current || !rightDoorRef.current) return;
    const [px, , pz] = playerIdxRef.current || [0, 0, 0];
    const shouldOpen = Math.hypot(px - -0.2, pz - -1.2) < 2.1;
    leftDoorRef.current.rotation.y = THREE.MathUtils.lerp(leftDoorRef.current.rotation.y, shouldOpen ? 0.95 : 0.15, delta * 6.0);
    rightDoorRef.current.rotation.y = THREE.MathUtils.lerp(rightDoorRef.current.rotation.y, shouldOpen ? -0.95 : -0.15, delta * 6.0);
  });

  return (
    <group position={[-0.2, 0, 0]} onClick={(e) => { e.stopPropagation(); if (onClickDoor) onClickDoor(); }}>
      <RoundedBox args={[2.45, 0.14, 0.22]} position={[0, 2.34, 0]} radius={0.015}><meshPhysicalMaterial color="#18181B" roughness={0.16} clearcoat={0.88} /></RoundedBox>
      {[-1.15, 1.15].map((px, pi) => (<RoundedBox key={pi} args={[0.14, 2.4, 0.20]} position={[px, 1.2, 0]} radius={0.015}><meshPhysicalMaterial color="#18181B" roughness={0.16} clearcoat={0.88} /></RoundedBox>))}
      <group ref={leftDoorRef} position={[-1.08, 1.12, 0]}>
        <RoundedBox args={[0.98, 2.15, 0.05]} position={[0.49, 0, 0]} radius={0.01}><meshBasicMaterial map={glassTex} transparent opacity={0.82} /></RoundedBox>
        <RoundedBox args={[0.04, 0.65, 0.09]} position={[0.88, 0, 0]} radius={0.01}><meshPhysicalMaterial color="#F8FAFC" metalness={0.85} roughness={0.12} clearcoat={0.9} /></RoundedBox>
      </group>
      <group ref={rightDoorRef} position={[1.08, 1.12, 0]}>
        <RoundedBox args={[0.98, 2.15, 0.05]} position={[-0.49, 0, 0]} radius={0.01}><meshBasicMaterial map={glassTex} transparent opacity={0.82} /></RoundedBox>
        <RoundedBox args={[0.04, 0.65, 0.09]} position={[-0.88, 0, 0]} radius={0.01}><meshPhysicalMaterial color="#F8FAFC" metalness={0.85} roughness={0.12} clearcoat={0.9} /></RoundedBox>
      </group>
    </group>
  );
}

function AnimatedStainlessElevator2F({ position, playerIdxRef, forceOpen, onClickElevator, signTex, showRoomSigns }) {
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
        <RoundedBox args={[1.65, 0.06, 0.72]} position={[0, 0.03, 0]} radius={0.01}><meshPhysicalMaterial color="#F8FAFC" roughness={0.16} clearcoat={0.85} /></RoundedBox>
        <RoundedBox args={[1.65, 0.06, 0.72]} position={[0, 2.08, 0]} radius={0.01}><meshBasicMaterial color="#FFFBEB" /></RoundedBox>
        <RoundedBox args={[1.65, 2.12, 0.06]} position={[0, 1.06, 0.32]} radius={0.01}><meshPhysicalMaterial map={oakTex} roughness={0.18} clearcoat={0.8} /></RoundedBox>
        <mesh position={[0, 1.38, 0.28]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.25, 0.95]} /><meshBasicMaterial map={mirrorTex} /></mesh>
      </group>
      <group position={[0, 1.02, 0.04]}>
        <RoundedBox ref={leftDoorRef} args={[0.67, 2.02, 0.05]} position={[-0.34, 0, 0]} radius={0.01} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial map={steelTex} color="#CBD5E1" metalness={0.68} roughness={0.18} clearcoat={0.8} /></RoundedBox>
        <RoundedBox ref={rightDoorRef} args={[0.67, 2.02, 0.05]} position={[0.34, 0, 0]} radius={0.01} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial map={steelTex} color="#CBD5E1" metalness={0.68} roughness={0.18} clearcoat={0.8} /></RoundedBox>
      </group>
      <RoundedBox args={[0.28, 2.28, 0.24]} position={[-0.82, 1.14, 0]} radius={0.015} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial color="#94A3B8" roughness={0.18} clearcoat={0.85} /></RoundedBox>
      <RoundedBox args={[0.28, 2.28, 0.24]} position={[0.82, 1.14, 0]} radius={0.015} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial color="#94A3B8" roughness={0.18} clearcoat={0.85} /></RoundedBox>
      <RoundedBox args={[1.92, 0.26, 0.25]} position={[0, 2.15, 0]} radius={0.015} castShadow userData={{ keepOpaque: true }}><meshPhysicalMaterial color="#94A3B8" roughness={0.18} clearcoat={0.85} /></RoundedBox>
      <RoundedBox args={[0.75, 2.28, 0.20]} position={[-1.32, 1.14, 0.02]} radius={0.015}><meshPhysicalMaterial color="#F4F6F8" roughness={0.18} clearcoat={0.85} /></RoundedBox>
      <RoundedBox args={[0.75, 2.28, 0.20]} position={[1.32, 1.14, 0.02]} radius={0.015}><meshPhysicalMaterial color="#F4F6F8" roughness={0.18} clearcoat={0.85} /></RoundedBox>
      {showRoomSigns && <Billboard position={[0, 2.55, 0]}><mesh><planeGeometry args={[1.15, 0.52]} /><meshBasicMaterial map={signTex} transparent /></mesh></Billboard>}
    </group>
  );
}

// =====================================================================
// 정품 LEGO ABS 카페 의자 & 손잡이 레고 머그컵 소품
// =====================================================================
function DetailedCafeChair({ position, rotationY = 0, seatColor = '#F472B6', onClick }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      <RoundedBox args={[0.42, 0.08, 0.42]} position={[0, 0.34, 0]} radius={0.02} castShadow receiveShadow>
        <meshPhysicalMaterial color={seatColor} roughness={0.16} clearcoat={0.9} clearcoatRoughness={0.12} />
      </RoundedBox>
      <RoundedBox args={[0.40, 0.28, 0.06]} position={[0, 0.54, -0.18]} radius={0.02} castShadow>
        <meshPhysicalMaterial color={seatColor} roughness={0.16} clearcoat={0.9} clearcoatRoughness={0.12} />
      </RoundedBox>
      {[[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.17, lz]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.34, 8]} />
          <meshPhysicalMaterial color="#CBD5E1" metalness={0.68} roughness={0.16} clearcoat={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function LegoCoffeeMugProp({ position, color = '#F472B6', rotationY = 0 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.045, 0]} castShadow>
        <cylinderGeometry args={[0.044, 0.040, 0.09, 12]} />
        <meshPhysicalMaterial color={color} roughness={0.14} clearcoat={0.92} />
      </mesh>
      <mesh position={[0, 0.088, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.036, 10]} />
        <meshStandardMaterial color="#451A03" roughness={0.2} />
      </mesh>
      <mesh position={[0.046, 0.046, 0]}>
        <torusGeometry args={[0.024, 0.008, 6, 10]} />
        <meshPhysicalMaterial color={color} roughness={0.14} clearcoat={0.92} />
      </mesh>
    </group>
  );
}

// =====================================================================
// 2층 레고 모듈러 마스터피스 디오라마 (ABS 클리어코트 · 내벽 스터드 · 512px)
// =====================================================================
function TwoFloorMasterpieceDiorama({
  activeZoneId,
  onSelectZone,
  onSitOnSeat,
  onSelectNpcForChat,
  activeNpcChatIdx,
  showRoomSigns,
  playerIdxRef,
  isElevatorModalOpen,
  remotePeers,
  onSelectRemotePeer,
  holyLightEvent
}) {
  const oakTex = useMemo(() => makeLegoWoodBrickTexture('#C67B42', '#8C4D20'), []);
  const steelTex = useMemo(() => makeBrushedSteelTexture(), []);
  const cafeFloorTex = useMemo(() => makeLegoTileTexture('#333B46', '#2B323C', '#1E242B', 8), []);
  const tileTex = useMemo(() => makeLegoTileTexture('#F4F6F8', '#E9EEF4', '#CBD5E1', 10), []);
  const greyRestroomTileTex = useMemo(() => makeLegoTileTexture('#94A3B8', '#8594A8', '#64748B', 8), []);
  const glassTex = useMemo(() => makeClearGlassTexture(), []);
  const mirrorTex = useMemo(() => makeBrightMirrorTexture(), []);
  const menuBoardTex = useMemo(() => makeCafeMenuBoardTexture(), []);

  const wallTopStuds = useMemo(() => {
    const pts = [];
    for (let x = -6.4; x <= 6.4; x += 0.45) pts.push([x, 2.53, -5.6]);
    for (let z = -5.2; z <= 5.6; z += 0.45) {
      pts.push([-6.6, 2.53, z]);
      pts.push([6.6, 2.53, z]);
    }
    return pts;
  }, []);

  const interiorWallStuds = useMemo(() => {
    const pts = [];
    for (let x = -6.2; x <= -3.4; x += 0.42) pts.push([x, 1.25, 2.6]);
    for (let x = 3.2; x <= 6.2; x += 0.42) {
      pts.push([x, 1.25, 0.85]);
      pts.push([x, 1.25, 3.1]);
    }
    return pts;
  }, []);

  const signs = useMemo(() => ({
    cafe: makeRoomSignTexture('2F 좋은나무 카페', '스틸&화이트 바리스타 카운터', '#D97706'),
    glassDoor: makeRoomSignTexture('카페 유리문', '다가가면 자동 개폐 출입문', '#0284C7'),
    office: makeRoomSignTexture('행정 사무실', 'PC 데스크 · 복합기 · 사역지원', '#2563EB'),
    pastorRoom: makeRoomSignTexture('담임목사 목양실', '축도(홀리라이트) · 1:1 면담실', '#8B5CF6'),
    menWc: makeRoomSignTexture('화장실 (남)', '센서 소변기 · 세면대 · 양변기', '#3B82F6'),
    womenWc: makeRoomSignTexture('화장실 (여)', '3연속 큐비클 · 핸드드라이어', '#EC4899'),
    stairs: makeRoomSignTexture('2F 계단실', '1F 로비 · 3F 본당 도보 이동', '#64748B'),
    elevator: makeRoomSignTexture('2F 엘리베이터', '자동문 개폐 · 전 층(1F~7F) 이동', '#10B981')
  }), []);

  useEffect(() => () => {
    [oakTex, steelTex, cafeFloorTex, tileTex, greyRestroomTileTex, glassTex, mirrorTex, menuBoardTex].forEach((t) => t.dispose());
    Object.values(signs).forEach((t) => t.dispose());
  }, [oakTex, steelTex, cafeFloorTex, tileTex, greyRestroomTileTex, glassTex, mirrorTex, menuBoardTex, signs]);

  const absMat = { roughness: 0.16, metalness: 0.02, clearcoat: 0.86, clearcoatRoughness: 0.12 };

  return (
    <group>
      {/* 0. 유광 블랙 레고 모듈러 베이스 & 복도 바닥 */}
      <RoundedBox args={[14.8, 0.34, 14.0]} position={[0, -0.19, 0]} radius={0.04} receiveShadow>
        <meshPhysicalMaterial color="#18181B" roughness={0.18} metalness={0.1} clearcoat={0.85} clearcoatRoughness={0.14} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.1, 0.005, 1.8]} receiveShadow>
        <planeGeometry args={[5.8, 6.2]} />
        <meshPhysicalMaterial map={tileTex} roughness={0.15} clearcoat={0.82} />
      </mesh>

      {/* 1. 북카페 존 */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -3.4]} receiveShadow>
          <planeGeometry args={[13.2, 4.4]} />
          <meshPhysicalMaterial map={cafeFloorTex} roughness={0.18} clearcoat={0.75} />
        </mesh>

        <group position={[0, 0, -1.2]}>
          {[-3.95, 3.85].map((gx, gi) => (
            <group key={`c_wall_${gi}`} position={[gx, 0, 0]}>
              <RoundedBox args={[5.2, 0.42, 0.16]} position={[0, 0.21, 0]} radius={0.015} castShadow receiveShadow><meshPhysicalMaterial map={oakTex} {...absMat} /></RoundedBox>
              <RoundedBox args={[5.2, 0.12, 0.18]} position={[0, 2.34, 0]} radius={0.01}><meshPhysicalMaterial color="#18181B" {...absMat} /></RoundedBox>
              <mesh position={[0, 1.35, 0]}><planeGeometry args={[5.0, 1.86]} /><meshBasicMaterial map={glassTex} transparent opacity={0.74} /></mesh>
            </group>
          ))}
          <AnimatedCafeGlassDoubleDoor2F playerIdxRef={playerIdxRef} glassTex={glassTex} onClickDoor={() => onSelectZone(ZONES_2F[3])} />
          {showRoomSigns && <Billboard position={[-0.2, 2.15, 0.2]}><mesh><planeGeometry args={[1.15, 0.48]} /><meshBasicMaterial map={signs.glassDoor} transparent /></mesh></Billboard>}
        </group>

        <group position={[-4.05, 0, -3.85]}>
          <group position={[0.1, 0, -1.58]}>
            <RoundedBox args={[4.5, 2.25, 0.12]} position={[0, 1.125, 0]} radius={0.01} receiveShadow><meshPhysicalMaterial color="#FAF9F5" {...absMat} /></RoundedBox>
            <mesh position={[0, 1.62, 0.075]}><planeGeometry args={[2.1, 1.05]} /><meshBasicMaterial map={menuBoardTex} /></mesh>
            <RoundedBox args={[3.8, 0.82, 0.56]} position={[0, 0.41, 0.34]} radius={0.015} castShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox>
            <RoundedBox args={[3.84, 0.05, 0.60]} position={[0, 0.84, 0.34]} radius={0.01}><meshPhysicalMaterial map={steelTex} metalness={0.78} roughness={0.16} clearcoat={0.85} /></RoundedBox>
          </group>

          <RoundedBox args={[3.85, 0.88, 0.88]} position={[0, 0.44, 0]} radius={0.015} castShadow receiveShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox>
          <RoundedBox args={[0.82, 0.88, 1.35]} position={[-1.52, 0.44, -0.65]} radius={0.015} castShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox>
          <RoundedBox args={[3.92, 0.055, 0.94]} position={[0, 0.90, 0]} radius={0.01} castShadow><meshPhysicalMaterial map={steelTex} color="#F1F5F9" metalness={0.78} roughness={0.16} clearcoat={0.85} /></RoundedBox>
          <RoundedBox args={[0.88, 0.055, 1.40]} position={[-1.52, 0.90, -0.65]} radius={0.01} castShadow><meshPhysicalMaterial map={steelTex} color="#F1F5F9" metalness={0.78} roughness={0.16} clearcoat={0.85} /></RoundedBox>

          <SafeLegoGlb url="/models/lego_pastry_display.glb" position={[-0.78, 0.92, 0.04]} scale={0.95} />
          <SafeLegoGlb url="/models/lego_pos_lamp_set.glb" position={[0.45, 0.92, 0.08]} scale={0.95} />
          <SafeLegoGlb url="/models/lego_espresso_machine.glb" position={[1.32, 0.92, -0.05]} rotation={[0, Math.PI / 2, 0]} scale={0.95} />

          <group position={[0, 2.38, 0]}>
            <RoundedBox args={[4.2, 0.04, 0.04]} position={[0, 0, 0.15]} radius={0.005}><meshStandardMaterial color="#18181B" /></RoundedBox>
            {[-1.35, -0.10, 1.15].map((lx, li) => (
              <group key={li} position={[lx, -0.48, 0.15]}>
                <mesh position={[0, 0.24, 0]}><cylinderGeometry args={[0.01, 0.01, 0.48, 6]} /><meshStandardMaterial color="#18181B" /></mesh>
                <mesh><sphereGeometry args={[0.20, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#18181B" roughness={0.16} clearcoat={0.9} side={THREE.DoubleSide} /></mesh>
                <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.19, 12]} /><meshBasicMaterial color="#FFE047" /></mesh>
              </group>
            ))}
          </group>

          <BotanicalMultiLeafPlant position={[2.28, 0, -0.15]} variant="ficus_tree" scale={0.95} />
        </group>

        <SafeLegoGlb url="/models/lego_menu_board.glb" position={[-1.95, 0, -1.75]} rotation={[0, 0.35, 0]} scale={0.82} />
        <SafeLegoGlb url="/models/lego_birch_fairy_tree.glb" position={[-1.35, 0, -1.85]} scale={1.0} />

        <group position={[-0.45, 0, -2.55]}>
          <RoundedBox args={[1.45, 0.06, 0.68]} position={[0, 0.62, 0]} radius={0.02} castShadow receiveShadow><meshPhysicalMaterial map={oakTex} {...absMat} /></RoundedBox>
          {[-0.55, 0.55].map((lx, li) => (<RoundedBox key={li} args={[0.08, 0.60, 0.58]} position={[lx, 0.30, 0]} radius={0.015}><meshPhysicalMaterial color="#18181B" {...absMat} /></RoundedBox>))}
          <LegoCoffeeMugProp position={[-0.25, 0.65, 0.05]} color="#F2CD37" rotationY={0.4} />
          <LegoCoffeeMugProp position={[0.22, 0.65, -0.06]} color="#0055BF" rotationY={-0.6} />
          {[-0.52, 0.52].map((bz, bi) => (
            <group key={`bench_${bi}`} position={[0, 0, bz]} onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); onSitOnSeat({ x: -0.45, z: -2.55 + bz, rotY: bi === 0 ? 0 : Math.PI, rowLabel: '2F 북카페 피크닉 벤치석', withCoffee: true }); }}>
              <RoundedBox args={[1.38, 0.06, 0.28]} position={[0, 0.35, 0]} radius={0.015} castShadow><meshPhysicalMaterial map={oakTex} {...absMat} /></RoundedBox>
            </group>
          ))}
        </group>

        {[[1.6, -3.2], [3.65, -2.25]].map(([tx, tz], tIdx) => (
          <group key={`pastel_tbl_${tIdx}`} position={[tx, 0, tz]}>
            <RoundedBox args={[1.25, 0.06, 0.78]} position={[0, 0.62, 0]} radius={0.02} castShadow receiveShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox>
            {[-0.50, 0.50].map((lx, li) => (<mesh key={li} position={[lx, 0.31, 0]}><cylinderGeometry args={[0.035, 0.035, 0.62, 10]} /><meshPhysicalMaterial color="#334155" roughness={0.18} clearcoat={0.8} /></mesh>))}
            <RoundedBox args={[0.42, 0.025, 0.28]} position={[0, 0.66, 0]} radius={0.008}><meshPhysicalMaterial map={oakTex} {...absMat} /></RoundedBox>
            <LegoCoffeeMugProp position={[-0.10, 0.67, 0.03]} color="#F472B6" rotationY={0.5} />
            <LegoCoffeeMugProp position={[0.10, 0.67, -0.03]} color="#38BDF8" rotationY={-0.8} />
            {/* 버터 스콘 브릭 */}
            <RoundedBox args={[0.09, 0.05, 0.09]} position={[0, 0.695, 0.06]} radius={0.015}><meshPhysicalMaterial color="#D97706" {...absMat} /></RoundedBox>

            {[
              [-0.75, 0, Math.PI / 2, '#F472B6'],
              [0.75, 0, -Math.PI / 2, '#38BDF8'],
              [-0.28, -0.56, 0, '#93C5FD'],
              [0.28, 0.56, Math.PI, '#F9A8D4']
            ].map(([cx, cz, cRot, cCol], ci) => (
              <DetailedCafeChair
                key={ci}
                position={[cx, 0, cz]}
                rotationY={cRot}
                seatColor={cCol}
                onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); onSitOnSeat({ x: tx + cx, z: tz + cz, rotY: cRot, rowLabel: '2F 북카페 라운지석', withCoffee: true }); }}
              />
            ))}
          </group>
        ))}

        <group position={[4.55, 0, -3.85]}>
          <RoundedBox args={[1.85, 0.06, 0.85]} position={[0, 0.62, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#334155" {...absMat} /></RoundedBox>
          <LegoCoffeeMugProp position={[-0.35, 0.65, 0.12]} color="#2ECC71" />
          <LegoCoffeeMugProp position={[0.40, 0.65, -0.10]} color="#FE8A18" rotationY={1.2} />
          {[-0.55, 0, 0.55].map((cx, ci) => (
            <React.Fragment key={ci}>
              <DetailedCafeChair position={[cx, 0, -0.58]} rotationY={0} seatColor="#1E293B" onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); onSitOnSeat({ x: 4.55 + cx, z: -3.85 - 0.58, rotY: 0, rowLabel: '2F 북카페 독서 테이블석', withCoffee: true }); }} />
              <DetailedCafeChair position={[cx, 0, 0.58]} rotationY={Math.PI} seatColor="#1E293B" onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); onSitOnSeat({ x: 4.55 + cx, z: -3.85 + 0.58, rotY: Math.PI, rowLabel: '2F 북카페 독서 테이블석', withCoffee: true }); }} />
            </React.Fragment>
          ))}
        </group>

        <SafeLegoGlb url="/models/lego_bookshelf.glb" position={[6.22, 0, -4.2]} rotation={[0, -Math.PI / 2, 0]} scale={0.98} />
        <SafeLegoGlb url="/models/lego_bookshelf.glb" position={[6.22, 0, -2.5]} rotation={[0, -Math.PI / 2, 0]} scale={0.98} />

        {showRoomSigns && <Billboard position={[-3.2, 2.25, -3.5]}><mesh><planeGeometry args={[1.25, 0.52]} /><meshBasicMaterial map={signs.cafe} transparent /></mesh></Billboard>}
      </group>

      {/* 2. 행정사무실 */}
      <group position={[-4.85, 0, 0.7]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
          <planeGeometry args={[3.6, 3.7]} />
          <meshPhysicalMaterial color="#EFE2C6" roughness={0.16} clearcoat={0.78} />
        </mesh>

        <SafeLegoGlb url="/models/lego_water_purifier.glb" position={[-1.35, 0, 1.05]} rotation={[0, Math.PI / 2, 0]} scale={0.92} />
        <SafeLegoGlb url="/models/lego_printer.glb" position={[-1.25, 0, -1.25]} rotation={[0, 0, 0]} scale={0.95} />
        <SafeLegoGlb url="/models/lego_file_cabinet.glb" position={[1.22, 0, -1.25]} scale={0.95} />

        <group position={[0.05, 0, -0.35]}>
          <SafeLegoGlb url="/models/lego_pc_desk.glb" position={[0, 0, 0]} rotation={[0, Math.PI, 0]} scale={0.95} />
          <group
            position={[-0.42, 0, -0.58]}
            onClick={(e) => { e.stopPropagation(); playKeyboardClackSound(); onSitOnSeat({ x: -5.22, z: -0.22, rotY: 0, rowLabel: '2F 행정사무실 북쪽 좌석', isOfficeSeat: true }); }}
          >
            <SafeLegoGlb url="/models/lego_office_chair.glb" rotation={[0, 0, 0]} scale={0.9} />
          </group>
        </group>

        <group position={[0.05, 0, 0.65]}>
          <SafeLegoGlb url="/models/lego_pc_desk.glb" position={[0, 0, 0]} rotation={[0, 0, 0]} scale={0.95} />
          <group
            position={[0.42, 0, 0.58]}
            onClick={(e) => { e.stopPropagation(); playKeyboardClackSound(); onSitOnSeat({ x: -4.38, z: 1.92, rotY: Math.PI, rowLabel: '2F 행정사무실 남쪽 좌석', isOfficeSeat: true }); }}
          >
            <SafeLegoGlb url="/models/lego_office_chair.glb" rotation={[0, Math.PI, 0]} scale={0.9} />
          </group>
        </group>

        {showRoomSigns && <Billboard position={[0, 1.95, 0]}><mesh><planeGeometry args={[1.18, 0.50]} /><meshBasicMaterial map={signs.office} transparent /></mesh></Billboard>}
      </group>

      {/* 3. 담임목사 목양실 */}
      <group position={[4.75, 0, -0.18]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
          <planeGeometry args={[3.8, 2.0]} />
          <meshPhysicalMaterial map={oakTex} roughness={0.16} clearcoat={0.82} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.55, 0.012, -0.25]} receiveShadow>
          <planeGeometry args={[2.15, 1.45]} />
          <meshPhysicalMaterial color="#64748B" roughness={0.22} clearcoat={0.6} />
        </mesh>

        <SafeLegoGlb url="/models/lego_bookshelf.glb" position={[-0.85, 0, -0.78]} scale={0.95} />
        <SafeLegoGlb url="/models/lego_bookshelf.glb" position={[0.78, 0, -0.78]} scale={0.95} />
        <SafeLegoGlb url="/models/lego_pastor_desk.glb" position={[0.52, 0, -0.18]} rotation={[0, -Math.PI / 2, 0]} scale={0.82} />
        <SafeLegoGlb url="/models/lego_executive_chair.glb" position={[1.15, 0, -0.28]} rotation={[0, -Math.PI / 2, 0]} scale={0.92} />
        <SafeLegoGlb url="/models/lego_book_stack.glb" position={[-1.45, 0, -0.45]} scale={0.9} />

        <DetailedCafeChair
          position={[-0.15, 0, 0.35]}
          rotationY={Math.PI / 2}
          seatColor="#E4CD9E"
          onClick={(e) => {
            e.stopPropagation();
            playLegoSnapSound();
            onSitOnSeat({ x: 4.75 - 0.15, z: -0.18 + 0.35, rotY: Math.PI / 2, rowLabel: '2F 목양실 1:1 기도·면담석' });
            if (onSelectNpcForChat) onSelectNpcForChat(NPCS_2F[1]);
          }}
        />

        {showRoomSigns && (
          <Billboard position={[0, 1.98, 0]}>
            <mesh onClick={(e) => { e.stopPropagation(); if (onSelectNpcForChat) onSelectNpcForChat(NPCS_2F[1]); }}>
              <planeGeometry args={[1.18, 0.50]} /><meshBasicMaterial map={signs.pastorRoom} transparent />
            </mesh>
          </Billboard>
        )}
      </group>

      {/* 4. 남·여 화장실 */}
      <group position={[4.75, 0, 1.98]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
          <planeGeometry args={[3.8, 2.2]} />
          <meshPhysicalMaterial map={greyRestroomTileTex} roughness={0.18} clearcoat={0.78} />
        </mesh>
        <group position={[-1.15, 0, 0.45]} rotation={[0, Math.PI / 2, 0]}>
          <SafeLegoGlb url="/models/lego_restroom_sink.glb" scale={0.95} />
          <mesh position={[0, 1.26, 0.175]}>
            <planeGeometry args={[0.78, 0.72]} />
            <meshBasicMaterial map={mirrorTex} side={THREE.DoubleSide} />
          </mesh>
        </group>
        {[-0.45, 0.15, 0.75].map((ux, ui) => (
          <SafeLegoGlb key={ui} url="/models/lego_urinal_partition.glb" position={[ux, 0, -0.82]} scale={0.95} />
        ))}
        <group position={[1.15, 0, 0.48]}>
          <RoundedBox args={[1.18, 1.65, 0.06]} position={[0, 0.825, -0.48]} radius={0.015} castShadow><meshPhysicalMaterial color="#D6D3D1" {...absMat} /></RoundedBox>
          <RoundedBox args={[0.06, 1.65, 0.92]} position={[-0.56, 0.825, 0]} radius={0.015} castShadow><meshPhysicalMaterial color="#E7E5E4" {...absMat} /></RoundedBox>
          <SafeLegoGlb url="/models/lego_toilet.glb" position={[0.18, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={0.95} />
        </group>
        {showRoomSigns && <Billboard position={[0, 1.85, 0]}><mesh><planeGeometry args={[1.15, 0.48]} /><meshBasicMaterial map={signs.menWc} transparent /></mesh></Billboard>}
      </group>

      <group position={[4.75, 0, 4.45]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
          <planeGeometry args={[3.8, 2.6]} />
          <meshPhysicalMaterial map={greyRestroomTileTex} roughness={0.18} clearcoat={0.78} />
        </mesh>
        <group position={[-1.25, 0, -0.55]} rotation={[0, 0, 0]}>
          <SafeLegoGlb url="/models/lego_restroom_sink.glb" scale={0.95} />
          <mesh position={[0, 1.26, 0.175]}>
            <planeGeometry args={[0.78, 0.72]} />
            <meshBasicMaterial map={mirrorTex} side={THREE.DoubleSide} />
          </mesh>
        </group>
        {[-0.32, 0.42, 1.16].map((cx, ci) => (
          <group key={`w_stall_${ci}`} position={[cx, 0, -0.55]}>
            <RoundedBox args={[0.05, 1.68, 1.05]} position={[-0.36, 0.84, 0]} radius={0.015} castShadow><meshPhysicalMaterial color="#C8BFA8" {...absMat} /></RoundedBox>
            <RoundedBox args={[0.56, 1.62, 0.05]} position={[0.04, 0.84, 0.52]} radius={0.015} castShadow><meshPhysicalMaterial color="#FAF8F5" {...absMat} /></RoundedBox>
            <SafeLegoGlb url="/models/lego_toilet.glb" position={[0.02, 0, -0.12]} scale={0.92} />
          </group>
        ))}
        <SafeLegoGlb url="/models/lego_hand_dryer.glb" position={[0.15, 1.05, 1.12]} rotation={[0, Math.PI, 0]} scale={0.95} />
        {showRoomSigns && <Billboard position={[0, 1.85, 0]}><mesh><planeGeometry args={[1.15, 0.48]} /><meshBasicMaterial map={signs.womenWc} transparent /></mesh></Billboard>}
      </group>

      {/* 5. 계단실 · 엘리베이터 · 내벽 · 외벽 · ABS 스터드 */}
      <group position={[-4.85, 0, 4.25]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow><planeGeometry args={[3.6, 3.1]} /><meshPhysicalMaterial color="#CBD5E1" roughness={0.18} clearcoat={0.78} /></mesh>
        {Array.from({ length: 6 }).map((_, i) => (
          <RoundedBox key={`st2_${i}`} args={[0.32, 0.10 + i * 0.08, 1.25]} position={[0.65 - i * 0.30, (0.10 + i * 0.08) / 2, 0.1]} radius={0.015} castShadow onClick={(e) => { e.stopPropagation(); onSelectZone(ZONES_2F[1]); }}>
            <meshPhysicalMaterial color={i % 2 === 0 ? '#F4F6F8' : '#A0A5A9'} {...absMat} />
          </RoundedBox>
        ))}
        {showRoomSigns && <Billboard position={[0, 1.68, 0]}><mesh><planeGeometry args={[1.12, 0.48]} /><meshBasicMaterial map={signs.stairs} transparent /></mesh></Billboard>}
      </group>

      <AnimatedStainlessElevator2F position={[-0.2, 0, 5.25]} playerIdxRef={playerIdxRef} forceOpen={isElevatorModalOpen} onClickElevator={() => onSelectZone(ZONES_2F[0])} signTex={signs.elevator} showRoomSigns={showRoomSigns} />

      <RoundedBox args={[0.16, 1.22, 1.5]} position={[-3.0, 0.61, -0.4]} radius={0.015} castShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox>
      <RoundedBox args={[0.16, 1.22, 1.1]} position={[-3.0, 0.61, 2.05]} radius={0.015} castShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox>
      <RoundedBox args={[3.6, 1.22, 0.16]} position={[-4.85, 0.61, 2.6]} radius={0.015} castShadow><meshPhysicalMaterial color="#E2E8F0" {...absMat} /></RoundedBox>
      <RoundedBox args={[0.16, 1.22, 0.6]} position={[2.8, 0.61, -0.9]} radius={0.015} castShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox>
      <RoundedBox args={[0.16, 1.22, 1.1]} position={[2.8, 0.61, 0.9]} radius={0.015} castShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox>
      <RoundedBox args={[0.16, 1.22, 1.3]} position={[2.8, 0.61, 3.1]} radius={0.015} castShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox>
      <RoundedBox args={[3.8, 1.22, 0.16]} position={[4.75, 0.61, 0.85]} radius={0.015} castShadow><meshPhysicalMaterial color="#E2E8F0" {...absMat} /></RoundedBox>
      <RoundedBox args={[3.8, 1.22, 0.16]} position={[4.75, 0.61, 3.1]} radius={0.015} castShadow><meshPhysicalMaterial color="#E2E8F0" {...absMat} /></RoundedBox>

      <SmartCutawayWall2F wallSide="north"><RoundedBox args={[14.4, 2.5, 0.24]} position={[0, 1.25, -5.6]} radius={0.02} receiveShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox></SmartCutawayWall2F>
      <SmartCutawayWall2F wallSide="west"><RoundedBox args={[0.24, 2.5, 11.6]} position={[-6.6, 1.25, 0.1]} radius={0.02} receiveShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox></SmartCutawayWall2F>
      <SmartCutawayWall2F wallSide="east"><RoundedBox args={[0.24, 2.5, 11.6]} position={[6.6, 1.25, 0.1]} radius={0.02} receiveShadow><meshPhysicalMaterial color="#F4F6F8" {...absMat} /></RoundedBox></SmartCutawayWall2F>

      <LegoStudGrid positions={wallTopStuds} color="#E2E8F0" radius={0.095} height={0.06} />
      <LegoStudGrid positions={interiorWallStuds} color="#CBD5E1" radius={0.075} height={0.05} />

      {/* 6. 성형 레고 미니피규어 NPC · 원격 성도 · 홀리라이트 · 마커 */}
      {NPCS_2F.map((npc, idx) => {
        const isTalking = idx === activeNpcChatIdx % NPCS_2F.length;
        const msgList = npc.dialogues || [];
        const msg = isTalking && msgList.length > 0 ? `${npc.name}: ${msgList[activeNpcChatIdx % msgList.length]}` : null;
        const isBlessingNow = holyLightEvent && holyLightEvent.pastorName === npc.name;
        return (
          <SharedChibiAvatar
            key={npc.id}
            position={[npc.x, npc.y || 0, npc.z]}
            patrolZ={npc.patrolZ || null}
            rotationY={npc.rotY || 0}
            isSeated={Boolean(npc.seated)}
            emote={isBlessingNow ? 'bless' : null}
            gender={npc.gender}
            hairStyle={npc.hairStyle}
            isSkirt={Boolean(npc.isSkirt)}
            autoWave={Boolean(npc.autoWave)}
            shirtColor={npc.shirt}
            pantsColor={npc.pants}
            hairColor={npc.hair}
            speechBubbleText={msg}
            seedOffset={idx * 1.4}
            onClick={(e) => { e.stopPropagation(); playLegoSnapSound(); if (npc.isOfficeStaff) playKeyboardClackSound(); if (onSelectNpcForChat) onSelectNpcForChat(npc); }}
          />
        );
      })}

      {(remotePeers || []).map((peer) => <RemoteMultiplayerAvatar2F key={peer.clientId} peer={peer} onClickPeer={onSelectRemotePeer} />)}
      {holyLightEvent && <HolyLightBeamEffect2F targetPos={holyLightEvent.targetPos} pastorName={holyLightEvent.pastorName} targetName={holyLightEvent.targetName} />}

      {ZONES_2F.map((z) => (
        <HologramMarker2F
          key={z.id}
          zone={z}
          isSelected={activeZoneId === z.id}
          onSelect={(sel) => { if (sel.isSeatZone && sel.seatTarget) onSitOnSeat(sel.seatTarget); else onSelectZone(sel); }}
        />
      ))}
    </group>
  );
}

// =====================================================================
// 플레이어 컨트롤러 & 카메라 초기 세팅
// =====================================================================
function PlayerController2F({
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
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 35px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`나 · ${isPastor ? '✝' : ''}${playerName}`, w / 2 + 18, h / 2 + 2);
    }, 460, 96);
  }, [playerName, playerOffice]);

  useEffect(() => () => nameTagTex.dispose(), [nameTagTex]);

  useFrame(({ camera }, delta) => {
    if (!playerGroupRef.current) return;

    if (seatedInfo) {
      playerIdxRef.current = [seatedInfo.x, 0, seatedInfo.z];
      playerGroupRef.current.position.set(seatedInfo.x, 0, seatedInfo.z);
      playerGroupRef.current.rotation.y = seatedInfo.rotY ?? Math.PI;
      if (walkingRef.current) { walkingRef.current = false; setIsWalkingState(false); }
      if (followCamEnabled && controlsRef?.current) {
        controlsRef.current.target.lerp(new THREE.Vector3(seatedInfo.x, 0.9, seatedInfo.z), delta * 4.5);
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
      const [nx, nz] = resolveCollision2F(cx + (dx / dist) * step, cz + (dz / dist) * step);
      const angle = Math.atan2(dx, dz);
      playerIdxRef.current = [nx, 0, nz];
      playerGroupRef.current.position.set(nx, 0, nz);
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
    <group ref={playerGroupRef} position={[-0.2, 0, 2.8]} rotation={[0, Math.PI, 0]}>
      <SharedChibiAvatar
        position={[0, 0, 0]}
        rotationY={0}
        gender={avatarConfig.gender}
        hairStyle={avatarConfig.hairStyle}
        isSkirt={Boolean(avatarConfig.isSkirt)}
        hasSunglasses={Boolean(avatarConfig.hasSunglasses)}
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

function InitialCameraSetup2F({ controlsRef }) {
  const { camera, size } = useThree();
  const initRef = useRef(false);
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    const isMobile = size.width < 640;
    camera.position.set(0, isMobile ? 14.2 : 11.4, isMobile ? 13.2 : 11.0);
    camera.fov = isMobile ? 42 : 36;
    camera.updateProjectionMatrix();
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0.4, -0.4);
      controlsRef.current.update();
    }
  }, [size.width, camera, controlsRef]);
  return null;
}

// =====================================================================
// 메인 CafeOffice2F
// =====================================================================
export default function CafeOffice2F({ setActiveScreen, onChangeFloor, onExitHome }) {
  const authUser = useAppStore((state) => state.authUser);
  const isMobile = useMemo(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false), []);
  const playerName = authUser?.name || localStorage.getItem('login_user_name') || '정신동';
  const playerOffice = authUser?.office || localStorage.getItem('login_user_office') || '성도';
  const canPlayerBless = isAuthorizedPastor(playerName, playerOffice);

  const clientIdRef = useRef(`peer2f_${playerName}_${Math.random().toString(36).slice(2, 8)}`);
  const controlsRef = useRef();
  const minimapRef = useRef(null);
  const playerIdxRef = useRef([-0.2, 0, 2.8]);
  const playerRotRef = useRef(Math.PI);
  const channelRef = useRef(null);
  const lastSyncTimeRef = useRef(0);

  const [avatarConfig] = useState(() => {
    try { const s = localStorage.getItem('gtc_metaverse_avatar_v1'); return s ? { ...DEFAULT_AVATAR_CONFIG, ...JSON.parse(s) } : DEFAULT_AVATAR_CONFIG; }
    catch { return DEFAULT_AVATAR_CONFIG; }
  });

  const [waypoints, setWaypoints] = useState([[-0.2, 2.8]]);
  const [seatedInfo, setSeatedInfo] = useState(null);
  const [activeZone, setActiveZone] = useState(ZONES_2F[3]);
  const [modalZone, setModalZone] = useState(null);
  const [emote, setEmote] = useState(null);
  const [myChatBubble, setMyChatBubble] = useState('');
  const [quickChatInput, setQuickChatInput] = useState('');
  const [isMusicOn, setIsMusicOn] = useState(false);
  const [followCamEnabled, setFollowCamEnabled] = useState(true);

  const [remotePeers, setRemotePeers] = useState([]);
  const [selectedRemotePeer, setSelectedRemotePeer] = useState(null);
  const [holyLightEvent, setHolyLightEvent] = useState(null);

  const [showCounselingModal, setShowCounselingModal] = useState(false);
  const [counselCategory, setCounselCategory] = useState('신앙·영적고민');
  const [counselTitle, setCounselTitle] = useState('');
  const [counselContent, setCounselContent] = useState('');
  const [isSubmittingCounsel, setIsSubmittingCounsel] = useState(false);
  const [counselSubmittedSuccess, setCounselSubmittedSuccess] = useState(false);

  const [selectedChatNpc, setSelectedChatNpc] = useState(null);
  const [chatReplyText, setChatReplyText] = useState('');

  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState(false);
  const [showRoomSigns, setShowRoomSigns] = useState(false);
  const [isBottomBarExpanded, setIsBottomBarExpanded] = useState(false);

  const [activeNpcChatIdx, setActiveNpcChatIdx] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setActiveNpcChatIdx((prev) => (prev + 1) % NPCS_2F.length), 4200);
    return () => { clearInterval(timer); toggleCafeBgm2F(false); };
  }, []);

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
    const channel = supabase.channel('metaverse_cafe_2f', { config: { presence: { key: clientIdRef.current } } });
    channelRef.current = channel;
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const peers = [];
        Object.keys(state).forEach((key) => { if (key !== clientIdRef.current && state[key]?.length) peers.push(state[key][state[key].length - 1]); });
        setRemotePeers(peers);
      })
      .on('broadcast', { event: 'holy_blessing_2f' }, ({ payload }) => {
        if (!payload) return;
        playHolyBlessingSound();
        setHolyLightEvent(payload);
        setTimeout(() => setHolyLightEvent(null), 7000);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          const [px, , pz] = playerIdxRef.current;
          await channel.track({ clientId: clientIdRef.current, name: playerName, office: playerOffice, x: px, z: pz, rotY: Math.PI, seated: false, emote: null, chatMsg: '', avatar: avatarConfig, ts: Date.now() });
        }
      });
    return () => { supabase.removeChannel(channel); channelRef.current = null; };
  }, [playerName, playerOffice, avatarConfig]);

  const triggerSocialAction = useCallback((emoteType, chatText = '') => {
    setEmote(emoteType);
    if (emoteType === 'typing') playKeyboardClackSound();
    if (chatText) setMyChatBubble(chatText);
    broadcastMyState({ emote: emoteType, chatMsg: chatText });
    setTimeout(() => { setEmote(null); broadcastMyState({ emote: null, chatMsg: chatText }); }, 4000);
    if (chatText) setTimeout(() => { setMyChatBubble(''); broadcastMyState({ emote: null, chatMsg: '' }); }, 5500);
  }, [broadcastMyState]);

  const triggerHolyBenediction2F = useCallback((pastorDisplayName, targetDisplayName, targetCoords) => {
    const eventPayload = { pastorName: pastorDisplayName, targetName: targetDisplayName, targetPos: targetCoords || [playerIdxRef.current[0], 0, playerIdxRef.current[2]], ts: Date.now() };
    playHolyBlessingSound();
    setHolyLightEvent(eventPayload);
    triggerSocialAction('pray', `아멘! 목양실에서 ${pastorDisplayName}의 축도를 받습니다`);
    if (channelRef.current) channelRef.current.send({ type: 'broadcast', event: 'holy_blessing_2f', payload: eventPayload }).catch(() => {});
    setTimeout(() => setHolyLightEvent(null), 7000);
  }, [triggerSocialAction]);

  const handleSubmitPastorCounseling = async (e) => {
    if (e) e.preventDefault();
    if (!counselTitle.trim() || !counselContent.trim()) return alert('면담 제목과 내용을 입력해 주세요.');
    setIsSubmittingCounsel(true);
    const payload = { user_name: playerName, category: counselCategory, title: `[2F목양실 1:1면담] ${counselTitle.trim()}`, content: counselContent.trim(), status: 'pending', created_at: new Date().toISOString() };
    try {
      if (supabase) await supabase.from('counseling_qna').insert([payload]);
      localStorage.setItem('admin_default_nav_tab', 'counseling');
      localStorage.setItem('latest_pastor_counsel_request', JSON.stringify(payload));
      window.dispatchEvent(new Event('storage'));
      setCounselSubmittedSuccess(true);
      triggerSocialAction('pray', '목양실에서 담임목사님께 1:1 신앙 면담을 신청했습니다');
    } catch (err) { alert('면담 신청 중 오류: ' + err.message); }
    finally { setIsSubmittingCounsel(false); }
  };

  const handleNavigateToAdminCounseling = () => {
    localStorage.setItem('admin_default_nav_tab', 'counseling');
    setShowCounselingModal(false);
    if (typeof setActiveScreen === 'function') setActiveScreen('admin');
  };

  const handleSitOnSeat = useCallback((seatData) => {
    setSeatedInfo(seatData);
    setWaypoints([[seatData.x, seatData.z]]);
    setTimeout(() => broadcastMyState(), 100);
  }, [broadcastMyState]);

  const handleStandUp = useCallback(() => { setSeatedInfo(null); setTimeout(() => broadcastMyState(), 100); }, [broadcastMyState]);

  const handleWalkTo = useCallback((tx, tz) => {
    if (seatedInfo) setSeatedInfo(null);
    const [sx, , sz] = playerIdxRef.current;
    setWaypoints(computeSmartPath2F(sx, sz, tx, tz));
  }, [seatedInfo]);

  const handleSelectNpcForChat = useCallback((npc) => {
    setChatReplyText((npc.dialogues && npc.dialogues[0]) || '할렐루야! 2층 좋은나무 북카페에 오신 것을 환영합니다');
    setSelectedChatNpc(npc);
    triggerSocialAction('wave');
  }, [triggerSocialAction]);

  useEffect(() => {
    if (!isMenuDrawerOpen) return;
    const mini = minimapRef.current;
    if (!mini) return;
    const ctx = mini.getContext('2d');
    const w = mini.width, h = mini.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#1E2026'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#D97706'; ctx.fillRect(6, 6, w - 12, 32);
    ctx.fillStyle = '#2563EB'; ctx.fillRect(6, 42, 30, 24);
    ctx.fillStyle = '#7C3AED'; ctx.fillRect(76, 40, 32, 15);
    ctx.fillStyle = '#10B981'; ctx.fillRect(42, 76, 26, 14);
    remotePeers.forEach((p) => {
      ctx.beginPath(); ctx.arc((((p.x || 0) + 6.8) / 13.6) * w, (((p.z || 0) + 5.6) / 11.4) * h, 3.2, 0, Math.PI * 2); ctx.fillStyle = '#34D399'; ctx.fill();
    });
    const [cx, , cz] = playerIdxRef.current;
    ctx.beginPath(); ctx.arc(((cx + 6.8) / 13.6) * w, ((cz + 5.6) / 11.4) * h, 4.2, 0, Math.PI * 2); ctx.fillStyle = '#FACC15'; ctx.fill();
  }, [waypoints, seatedInfo, isMenuDrawerOpen, remotePeers]);

  const handlePositionUpdate = useCallback((px, pz, rotAngle) => {
    playerRotRef.current = rotAngle;
    const found = ZONES_2F.find((z) => Math.hypot(px - z.pos[0], pz - z.pos[2]) < 1.35) || null;
    setActiveZone((prev) => (prev?.id === found?.id ? prev : found));
    const now = Date.now();
    if (now - lastSyncTimeRef.current > 200) { lastSyncTimeRef.current = now; broadcastMyState(); }
  }, [broadcastMyState]);

  const darkPillStyle = { backgroundColor: 'rgba(24, 24, 27, 0.90)', color: '#FFFFFF', borderColor: 'rgba(255, 255, 255, 0.16)' };

  return (
    <div translate="no" style={{ backgroundColor: '#ECEFF4' }} className="notranslate w-full h-full relative overflow-hidden select-none font-sans">
      <header className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <button type="button" onClick={onExitHome} style={darkPillStyle} className="h-8 px-3 rounded-xl backdrop-blur-md border shadow-lg text-xs font-black flex items-center gap-2 pointer-events-auto cursor-pointer whitespace-nowrap shrink-0">
          <span>◀ 2F LEGO 북카페</span>
          <span className="flex items-center gap-1 text-[10.5px] text-emerald-300 border-l border-white/15 pl-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            {remotePeers.length + 1}명
          </span>
        </button>

        <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
          <button type="button" onClick={() => { setCounselSubmittedSuccess(false); setShowCounselingModal(true); }} className="h-8 px-2.5 rounded-xl bg-amber-400 text-stone-950 shadow-lg text-[11px] font-black cursor-pointer whitespace-nowrap">
            면담
          </button>
          <button type="button" onClick={() => setIsMenuDrawerOpen((p) => !p)} style={darkPillStyle} className="h-8 px-3 rounded-xl backdrop-blur-md border shadow-lg text-[11.5px] font-black cursor-pointer whitespace-nowrap">
            {isMenuDrawerOpen ? '닫기' : '메뉴'}
          </button>
        </div>
      </header>

      {isMenuDrawerOpen && (
        <div onClick={() => setIsMenuDrawerOpen(false)} className="fixed inset-0 z-30 bg-black/30 backdrop-blur-[1px] flex justify-end pt-12 pr-2.5">
          <div onClick={(e) => e.stopPropagation()} style={darkPillStyle} className="w-[252px] max-h-[80vh] backdrop-blur-xl rounded-2xl border shadow-2xl p-3 space-y-2.5 overflow-y-auto hide-scrollbar">
            <div className="flex justify-center">
              <canvas ref={minimapRef} width={114} height={94} className="rounded-xl border border-white/10" />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); handleWalkTo(4.2, -0.2); setSelectedChatNpc(NPCS_2F[1]); setChatReplyText(NPCS_2F[1].dialogues[0]); }} className="py-2 px-2 rounded-xl bg-purple-600 text-white text-[11px] font-black cursor-pointer">목양실</button>
              <button type="button" onClick={() => { setIsMenuDrawerOpen(false); setCounselSubmittedSuccess(false); setShowCounselingModal(true); }} className="py-2 px-2 rounded-xl bg-amber-400 text-stone-950 text-[11px] font-black cursor-pointer">1:1 면담</button>
              <button type="button" onClick={() => { const n = !isMusicOn; setIsMusicOn(n); toggleCafeBgm2F(n); }} className={`py-2 px-2 rounded-xl text-[11px] font-bold cursor-pointer ${isMusicOn ? 'bg-emerald-500 text-stone-950' : 'bg-white/10 text-white'}`}>{isMusicOn ? 'BGM 켜짐' : '카페 BGM'}</button>
              <button type="button" onClick={() => setFollowCamEnabled((p) => !p)} className={`py-2 px-2 rounded-xl text-[11px] font-bold cursor-pointer ${followCamEnabled ? 'bg-sky-500 text-stone-950' : 'bg-white/10 text-white'}`}>{followCamEnabled ? '추적뷰 ON' : '자유 시점'}</button>
              <button type="button" onClick={() => setShowRoomSigns((p) => !p)} className={`col-span-2 py-2 px-2 rounded-xl text-[11px] font-bold cursor-pointer ${showRoomSigns ? 'bg-blue-600 text-white' : 'bg-white/10 text-zinc-300'}`}>{showRoomSigns ? '공간 간판 ON' : '공간 간판 OFF'}</button>
            </div>
            <div className="border-t border-white/10 pt-2 space-y-1">
              <span className="text-[10px] font-bold text-zinc-400 block">2층 8대 구역 이동</span>
              {ZONES_2F.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    if (z.isSeatZone && z.seatTarget) handleSitOnSeat(z.seatTarget);
                    else if (z.isPastorRoomZone) { handleWalkTo(4.2, -0.2); setSelectedChatNpc(NPCS_2F[1]); setChatReplyText(NPCS_2F[1].dialogues[0]); }
                    else if (z.isOfficeZone) { playKeyboardClackSound(); handleWalkTo(-4.4, 1.0); setSelectedChatNpc(NPCS_2F[2]); setChatReplyText(NPCS_2F[2].dialogues[0]); }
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

      <div className="absolute bottom-2.5 left-2.5 z-20 flex flex-col gap-1.5 max-w-[calc(100vw-20px)] sm:max-w-[440px]">
        {isBottomBarExpanded ? (
          <div style={darkPillStyle} className="p-2 rounded-2xl backdrop-blur-md border shadow-2xl space-y-1.5">
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
              {[
                { label: '커피', emote: 'wave', msg: '좋은나무 북카페 커피가 정말 맛있네요!' },
                { label: '타이핑', emote: 'wave', msg: '주보와 사역 자료를 정리합니다!' },
                { label: '인사', emote: 'wave', msg: '성도님 반갑습니다! 차 한잔 하세요' },
                { label: '기도', emote: 'pray', msg: '두 손 모아 간절히 기도합니다' },
                { label: '춤', emote: 'dance', msg: '기쁨으로 랄랄라!' }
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

      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
      >
        <color attach="background" args={['#E9EDF2']} />
        <PerspectiveCamera makeDefault position={[0, 11.4, 11.0]} fov={36} near={0.1} far={220} />
        <InitialCameraSetup2F controlsRef={controlsRef} />

        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.4} position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[22, 22, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.7} position={[-12, 6, 10]} rotation={[0, Math.PI / 4, 0]} scale={[14, 10, 1]} color="#FFF7E6" />
          <Lightformer form="rect" intensity={1.3} position={[12, 4, -8]} rotation={[0, -Math.PI / 3, 0]} scale={[14, 10, 1]} color="#E0F2FE" />
        </Environment>

        <ambientLight intensity={0.72} color="#FFFFFF" />
        <hemisphereLight args={['#FFFDF7', '#CBD5E1', 0.65]} />
        <directionalLight
          position={[-6, 14, 10]}
          intensity={1.58}
          color="#FFF8EB"
          castShadow
          shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]}
          shadow-bias={-0.0005}
        />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} onClick={(e) => { e.stopPropagation(); handleWalkTo(e.point.x, e.point.z); }}>
          <planeGeometry args={[14.2, 13.4]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>

        <TwoFloorMasterpieceDiorama
          activeZoneId={activeZone?.id}
          onSelectZone={(z) => { const dest = z.roomTarget || [z.pos[0], z.pos[2]]; handleWalkTo(dest[0], dest[1]); setModalZone(z); }}
          onSitOnSeat={handleSitOnSeat}
          onSelectNpcForChat={handleSelectNpcForChat}
          activeNpcChatIdx={activeNpcChatIdx}
          showRoomSigns={showRoomSigns}
          playerIdxRef={playerIdxRef}
          isElevatorModalOpen={Boolean(modalZone?.isElevator)}
          remotePeers={remotePeers}
          onSelectRemotePeer={(peer) => setSelectedRemotePeer(peer)}
          holyLightEvent={holyLightEvent}
        />

        <PlayerController2F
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

      {selectedRemotePeer && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setSelectedRemotePeer(null)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-sm border border-amber-500/40 rounded-3xl p-5 shadow-2xl space-y-3.5 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div><span className="text-[10px] font-bold text-amber-400 block">2층 북카페·목양실 성도 교제</span><h3 className="text-base font-black text-white">{selectedRemotePeer.name} ({selectedRemotePeer.office || '성도'})</h3></div>
              <button onClick={() => setSelectedRemotePeer(null)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => { triggerSocialAction('wave', `${selectedRemotePeer.name}님! 같이 커피 마셔요`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-xs font-black text-amber-200 cursor-pointer">같이 커피</button>
              <button onClick={() => { triggerSocialAction('wave', `${selectedRemotePeer.name}님 반갑습니다!`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer">인사하기</button>
              <button onClick={() => { triggerSocialAction('pray', `${selectedRemotePeer.name}님을 위해 함께 중보합니다`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer">중보기도</button>
              <button onClick={() => { triggerSocialAction('wave', `${selectedRemotePeer.name}님과 함께 사역 준비`); setSelectedRemotePeer(null); }} className="p-2.5 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer">같이 업무</button>
            </div>
            {canPlayerBless && (
              <button onClick={() => { triggerHolyBenediction2F(`${playerName} 목사님`, selectedRemotePeer.name, [selectedRemotePeer.x || -0.2, 0, selectedRemotePeer.z || 2.2]); setSelectedRemotePeer(null); }} style={{ backgroundColor: '#F59E0B', color: '#030712' }} className="w-full py-3 rounded-2xl font-black text-xs cursor-pointer">
                [{selectedRemotePeer.name}] 성도에게 축도 내리기
              </button>
            )}
          </div>
        </div>
      )}

      {showCounselingModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setShowCounselingModal(false)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-purple-500/50 rounded-3xl p-5 shadow-2xl space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div><span className="text-[10px] font-mono font-bold text-purple-400 block">PASTORAL COUNSELING OFFICE</span><h3 className="text-base font-black text-white">담임목사님 1:1 목양 면담 신청</h3></div>
              <button onClick={() => setShowCounselingModal(false)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            {counselSubmittedSuccess ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-center space-y-2">
                  <h4 className="text-sm font-black text-emerald-300">1:1 목양 면담 신청이 접수되었습니다!</h4>
                </div>
                <button onClick={handleNavigateToAdminCounseling} style={{ backgroundColor: '#8B5CF6', color: '#FFFFFF' }} className="w-full py-3 rounded-2xl font-black text-xs cursor-pointer">어드민 콘솔 [신앙 상담실]로 이동 ➔</button>
              </div>
            ) : (
              <form onSubmit={handleSubmitPastorCounseling} className="space-y-3">
                <div className="grid grid-cols-3 gap-1.5">
                  {['신앙·영적고민', '가정·자녀기도', '일터·진로심방'].map((cat) => (
                    <button key={cat} type="button" onClick={() => setCounselCategory(cat)} className={`py-2 rounded-xl text-[11px] font-black border cursor-pointer ${counselCategory === cat ? 'bg-purple-600 border-purple-400 text-white' : 'bg-white/5 border-white/10 text-zinc-400'}`}>{cat}</button>
                  ))}
                </div>
                <input type="text" value={counselTitle} onChange={(e) => setCounselTitle(e.target.value)} placeholder="면담 제목 입력 *" className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-white outline-none" required />
                <textarea rows={4} value={counselContent} onChange={(e) => setCounselContent(e.target.value)} placeholder="나누고 싶은 기도제목 및 내용 *" className="w-full p-3 rounded-xl bg-black border border-white/15 text-xs text-white outline-none resize-none" required />
                <button type="submit" disabled={isSubmittingCounsel} style={{ backgroundColor: '#10B981', color: '#030712' }} className="w-full py-3 rounded-2xl font-black text-xs cursor-pointer">{isSubmittingCounsel ? '전송 중...' : '면담 신청 등록하기'}</button>
              </form>
            )}
          </div>
        </div>
      )}

      {selectedChatNpc && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-3 sm:p-4" onClick={() => setSelectedChatNpc(null)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-amber-500/40 rounded-3xl p-5 shadow-2xl space-y-3.5 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div><span style={{ color: '#FDE047' }} className="text-[10.5px] font-bold block">{selectedChatNpc.role}</span><h3 className="text-sm sm:text-base font-black">{selectedChatNpc.name}</h3></div>
              <button onClick={() => setSelectedChatNpc(null)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs leading-relaxed text-amber-100">"{chatReplyText}"</div>
            {selectedChatNpc.canBless && (
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => { const pn = selectedChatNpc.name; setSelectedChatNpc(null); triggerHolyBenediction2F(pn, playerName, playerIdxRef.current); }} style={{ backgroundColor: '#F59E0B', color: '#030712' }} className="py-2.5 rounded-xl font-black text-xs cursor-pointer">축도 받기</button>
                <button onClick={() => { setSelectedChatNpc(null); setCounselSubmittedSuccess(false); setShowCounselingModal(true); }} style={{ backgroundColor: '#8B5CF6', color: '#FFFFFF' }} className="py-2.5 rounded-xl font-black text-xs cursor-pointer">1:1 면담</button>
              </div>
            )}
            <button onClick={() => { triggerSocialAction('wave', '따뜻한 아메리카노 한 잔 마십니다'); setSelectedChatNpc(null); }} className="w-full p-2.5 rounded-xl bg-white/10 hover:bg-amber-500/25 text-xs font-bold cursor-pointer">아메리카노 주문하고 마시기</button>
          </div>
        </div>
      )}

      {modalZone && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setModalZone(null)}>
          <div style={{ backgroundColor: '#111827', color: '#FFFFFF' }} className="w-full max-w-md border border-white/20 rounded-3xl p-5 shadow-2xl space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span style={{ backgroundColor: '#10B981', color: '#030712' }} className="px-2.5 py-1 rounded-full font-black text-xs">{modalZone.badge}</span>
              <button onClick={() => setModalZone(null)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <h3 className="text-base font-black">{modalZone.title}</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">{modalZone.desc}</p>
            {modalZone.isElevator && onChangeFloor && (
              <div className="space-y-1.5 pt-1">
                {[
                  { fl: '1F', label: '1F LEGO 메인 로비 & 필로티 주차장' },
                  { fl: '2F', label: '2F LEGO 북카페 · 목양실 · 사무실 (현재)' },
                  { fl: '3F', label: '3F LEGO 대예배당 본당' },
                  { fl: '4F', label: '4F LEGO 영유아 예배실' },
                  { fl: '5F', label: '5F LEGO 소예배 · 찬양홀 · 식당' },
                  { fl: '6F', label: '6F 다음세대 교육관' },
                  { fl: '7F', label: '7F LEGO 좋은나무 브릭월드' }
                ].map((item) => (
                  <button key={item.fl} onClick={() => { setModalZone(null); onChangeFloor(item.fl); }} className="w-full p-2.5 rounded-xl bg-white/10 hover:bg-emerald-600 text-left text-xs font-black flex justify-between cursor-pointer">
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