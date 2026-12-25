// src/metaverse/SkyGarden7F.js (PART 1 — 126종 블렌더 GLB 자동 연결 · 멀티플레이어 이름표 · 기존 기능 100% 유지)
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  PerspectiveCamera,
  OrbitControls,
  RoundedBox,
  Sky,
  Environment,
  Lightformer
} from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore } from '../store/useAppStore';
import { supabase } from '../lib/supabase';
import { SharedChibiAvatar, SafeLegoGlb } from '../pages/VirtualChurchLobby';
import {
  LegoSpeedSupercar,
  LegoCitySUV,
  LegoCitySedan,
  LegoChristmasExpressTruck
} from './LegoVehicles';
import {
  LegoGiantChristmasTree,
  LegoSnowman,
  LegoSantaSleighAndReindeer,
  LegoChristmasWreath,
  LegoCandyCane,
  LegoGarlandString,
  LegoGiftBoxCluster,
  LegoChristmasFireplace,
  LegoFallingSnow
} from './LegoChristmasPack';
import {
  LEGO_SPEC,
  LEGO_FINISH_MODES,
  OFFICIAL_LEGO_COLORS,
  LEGO_PART_CATEGORIES,
  ULTRA_LEGO_SHAPES,
  ULTRA_SHAPE_MAP,
  LEGO_BLUEPRINTS,
  getUltraPieceBounds,
  getBeveledLegoStudGeo,
  getAbsMicroRoughnessTexture,
  AuthenticLegoBrick3D,
  LegoPartIconSvg,
  dampAngleY,
  SafeWebGLContextGuard,
  WebGLRecoveryOverlay,
  useSafeCanvasStatus
} from './LegoBrickCore';
import {
  BLOCK_CATALOG,
  PROP_CATEGORIES,
  PROP_CATALOG,
  NPC_CATALOG,
  CROP_CATALOG,
  ANIMAL_CATALOG,
  FISH_CATALOG,
  VILLAGE_QUESTS,
  MATERIAL_META,
  BLOCK_MAP_META,
  CROP_MAP_META,
  ANIMAL_MAP_META,
  MEADOW_BRIDGE_SPEC,
  blockKey,
  createBlockTextures,
  buildCulledGeometries,
  generateBiomeWorld,
  expandWorldTerrain,
  getBridgeSurfaceY,
  getSurfaceBelow,
  getSurfaceInfo,
  canPlayerMoveTo,
  isCellOccupied,
  getFenceConnections,
  detectRoomAt
} from './voxel/VoxelEngine';

const STORAGE_KEY_WORLD = 'gtc_openworld_7f_lego_v14';
const STORAGE_KEY_META = 'gtc_openworld_7f_meta_v10';

const DEFAULT_AVATAR = {
  gender: 'male',
  hairStyle: 'm_classic',
  isSkirt: false,
  shirtColor: '#0055BF',
  pantsColor: '#1E293B',
  hairColor: '#27272A'
};

const DEFAULT_META = {
  hearts: 60,
  quests: {},
  openedChests: {},
  materials: { wood: 20, stone: 20, dirt: 14, coal: 8, iron: 12, gold: 8, crystal: 4, glass: 12, cloth: 8, straw: 4, crop: 4 },
  props: { hay_bale: 2, fruit_basket: 2, well: 1, campfire: 1, fence_wood: 6, lego_car_red: 1, park_bench: 2 }
};

const NPC_META_MAP = NPC_CATALOG.reduce((acc, n) => { acc[n.id] = n; return acc; }, {});
const FISH_META_MAP = FISH_CATALOG.reduce((acc, f) => { acc[f.id] = f; return acc; }, {});

const ABS_MAT = {
  roughness: 0.145,
  metalness: 0.0,
  ior: 1.54,
  clearcoat: 0.90,
  clearcoatRoughness: 0.095,
  envMapIntensity: 1.15,
  get roughnessMap() { return getAbsMicroRoughnessTexture(); }
};

// ★ 블렌더로 추출한 126종 GLB 자동 매핑 테이블
const PROP_GLB_MAP = {
  lego_bus: '/models/vehicles/city_bus.glb',
  lego_firetruck: '/models/vehicles/firetruck.glb',
  piano: '/models/instruments/grand_piano.glb',
  drum: '/models/instruments/drum_set.glb',
  guitar_ac: '/models/instruments/acoustic_guitar.glb',
  guitar_el: '/models/instruments/electric_guitar.glb',
  cello: '/models/instruments/cello.glb',
  synth: '/models/instruments/synthesizer.glb',
  mic: '/models/instruments/stand_mic.glb',
  flower_tulip: '/models/plants/tulip.glb',
  flower_lavender: '/models/plants/lavender.glb',
  flower_daisy: '/models/plants/daisy.glb',
  flower_rose: '/models/plants/rose.glb'
};

const GLB_CAT_LABELS = {
  vehicles: '차량',
  plants: '식물·꽃',
  trees: '나무',
  crops: '작물',
  animals: '동물',
  instruments: '악기'
};

// =====================================================================
// 1. 레고 딸깍(Snap) & 수영/동물 사운드 엔진
// =====================================================================
let sharedAudioCtx = null;
function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(() => {});
  return sharedAudioCtx;
}

const playSfx = (type = 'place', muted = false) => {
  if (muted) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'fanfare' || type === 'harvest') {
      const notes = type === 'fanfare' ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880.0];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.055, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.26);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + i * 0.08); osc.stop(now + i * 0.08 + 0.27);
      });
      return;
    }

    if (type === 'step' || type === 'splash' || type === 'water') {
      const dur = type === 'water' ? 0.24 : type === 'splash' ? 0.18 : 0.05;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.42));
      const src = ctx.createBufferSource(); src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = type === 'step' ? 'lowpass' : 'bandpass';
      filter.frequency.setValueAtTime(type === 'water' ? 1150 : type === 'splash' ? 880 : 380, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(type === 'water' ? 0.06 : type === 'splash' ? 0.048 : 0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start(now);
      return;
    }

    const osc = ctx.createOscillator(), gain = ctx.createGain();
    if (type === 'place') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.045);
      gain.gain.setValueAtTime(0.068, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    } else if (type === 'jump') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(250, now); osc.frequency.exponentialRampToValueAtTime(530, now + 0.11);
      gain.gain.setValueAtTime(0.045, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (type === 'hit') {
      osc.type = 'square'; osc.frequency.setValueAtTime(220, now); osc.frequency.exponentialRampToValueAtTime(110, now + 0.05);
      gain.gain.setValueAtTime(0.045, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    } else if (type === 'door') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(180, now); osc.frequency.exponentialRampToValueAtTime(280, now + 0.08);
      gain.gain.setValueAtTime(0.055, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else {
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(260, now); osc.frequency.exponentialRampToValueAtTime(90, now + 0.07);
      gain.gain.setValueAtTime(0.05, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    }
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.13);
  } catch (_) {}
};

const playAnimalSfx = (animalType, muted = false) => {
  if (muted) return;
  try {
    const ctx = getAudioCtx(); if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = ['lion', 'tiger', 'dino', 'polar_bear'].includes(animalType) ? 'sawtooth' : 'triangle';
    const startF = animalType === 'chick' ? 1400 : animalType === 'cat' ? 680 : animalType === 'elephant' ? 520 : ['lion', 'tiger', 'dino'].includes(animalType) ? 160 : 320;
    const endF = animalType === 'chick' ? 1800 : animalType === 'elephant' ? 880 : ['lion', 'tiger', 'dino'].includes(animalType) ? 85 : 210;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.18);
    gain.gain.setValueAtTime(0.05, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(now); osc.stop(now + 0.24);
  } catch (_) {}
};

function makeNameTagTex(label, color = '#38BDF8') {
  const canvas = document.createElement('canvas');
  canvas.width = 420; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
  ctx.beginPath(); ctx.roundRect(6, 6, 408, 84, 42); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 30px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 210, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// 7층 원격 성도 아바타 (이름표 메모리 누수 방지)
function RemotePeer7F({ peer }) {
  const nameTagTex = useMemo(() => makeNameTagTex(peer.name || '성도', '#34D399'), [peer.name]);
  useEffect(() => () => nameTagTex.dispose(), [nameTagTex]);

  return (
    <SharedChibiAvatar
      position={[peer.x || 0, peer.y || 0.5, peer.z || 0]}
      targetPosition={[peer.x || 0, peer.y || 0.5, peer.z || 0]}
      gender={peer.avatar?.gender || 'male'}
      hairStyle={peer.avatar?.hairStyle || 'm_classic'}
      isSkirt={Boolean(peer.avatar?.isSkirt)}
      shirtColor={peer.avatar?.shirtColor || '#0055BF'}
      pantsColor={peer.avatar?.pantsColor || '#1E293B'}
      hairColor={peer.avatar?.hairColor || '#27272A'}
      nameTagTexture={nameTagTex}
    />
  );
}

// =====================================================================
// 2. 유광 블랙 레고 베이스 · ABS 스터드 · 스터드 스냅 가이드
// =====================================================================
function LegoDioramaBaseBorder({ radius = 18 }) {
  const span = radius * 2 + 2.2;
  const edge = radius + 0.85;
  return (
    <group position={[0, -0.35, 0]}>
      <RoundedBox args={[span, 1.15, 0.75]} position={[0, 0, -edge]} radius={0.04} receiveShadow>
        <meshPhysicalMaterial color="#16181D" roughness={0.18} metalness={0.08} clearcoat={0.8} clearcoatRoughness={0.15} />
      </RoundedBox>
      <RoundedBox args={[span, 1.15, 0.75]} position={[0, 0, edge]} radius={0.04} receiveShadow>
        <meshPhysicalMaterial color="#16181D" roughness={0.18} metalness={0.08} clearcoat={0.8} clearcoatRoughness={0.15} />
      </RoundedBox>
      <RoundedBox args={[0.75, 1.15, span]} position={[-edge, 0, 0]} radius={0.04} receiveShadow>
        <meshPhysicalMaterial color="#16181D" roughness={0.18} metalness={0.08} clearcoat={0.8} clearcoatRoughness={0.15} />
      </RoundedBox>
      <RoundedBox args={[0.75, 1.15, span]} position={[edge, 0, 0]} radius={0.04} receiveShadow>
        <meshPhysicalMaterial color="#16181D" roughness={0.18} metalness={0.08} clearcoat={0.8} clearcoatRoughness={0.15} />
      </RoundedBox>
    </group>
  );
}

function LegoWorldStuds({ blockMap }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  const studData = useMemo(() => {
    const items = [];
    const offsets = [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]];
    Object.entries(blockMap || {}).forEach(([k, type]) => {
      if (type === 'water' || type === 'glass' || type === 'asphalt' || type === 'crosswalk') return;
      const [x, y, z] = k.split(',').map(Number);
      const above = blockMap[blockKey(x, y + 1, z)];
      if (above && above !== 'water' && above !== 'glass') return;
      const hex = BLOCK_MAP_META[type]?.color || '#A0A5A9';
      for (let i = 0; i < 4; i++) {
        items.push({ x: x + offsets[i][0], y: y + 0.498, z: z + offsets[i][1], color: hex });
      }
    });
    return items;
  }, [blockMap]);

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst || studData.length === 0) return;
    for (let i = 0; i < studData.length; i++) {
      const s = studData[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      tmpColor.set(s.color);
      inst.setColorAt(i, tmpColor);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, [studData, dummy, tmpColor]);

  if (studData.length === 0) return null;

  const beveledStudGeo = useMemo(() => getBeveledLegoStudGeo(), []);

  return (
    <instancedMesh ref={meshRef} args={[beveledStudGeo, null, studData.length]} receiveShadow>
      <meshPhysicalMaterial
        roughness={0.145}
        metalness={0.0}
        ior={1.54}
        clearcoat={0.90}
        clearcoatRoughness={0.095}
        envMapIntensity={1.15}
      />
    </instancedMesh>
  );
}

function LegoBuildSnapGrid({ position, rotationY = 0, isValid = true }) {
  const gridTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    const cells = 8, step = 512 / cells;
    for (let r = 0; r < cells; r++) {
      for (let col = 0; col < cells; col++) {
        const cx = col * step + step / 2, cy = r * step + step / 2;
        const dist = Math.hypot(col - 3.5, r - 3.5) / 4.8;
        const alpha = Math.max(0, 0.85 - dist * 0.88);
        if (alpha <= 0.04) continue;
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.55})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(col * step + 1, r * step + 1, step - 2, step - 2);
        ctx.beginPath();
        ctx.arc(cx, cy, step * 0.28, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => () => gridTex.dispose(), [gridTex]);
  if (!position) return null;

  return (
    <group position={[position[0], position[1] + 0.025, position[2]]} rotation={[0, rotationY, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.0, 4.0]} />
        <meshBasicMaterial map={gridTex} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.03, 1.35]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.32, 0.48, 3]} />
        <meshBasicMaterial color={isValid ? '#4ADE80' : '#EF4444'} transparent opacity={0.94} />
      </mesh>
    </group>
  );
}

// =====================================================================
// 3. LEGO 나무 (블렌더 GLB 자동 적용)
// =====================================================================
function SlopedLegoTree3D({ tree }) {
  const { x, z, baseY = 0.5, variant = 'oak', scale = 1.0 } = tree;
  const swayRef = useRef();
  useFrame(({ clock }) => {
    if (swayRef.current) {
      swayRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.4 + x * 0.6 + z * 0.4) * 0.022;
    }
  });

  if (variant === 'palm') {
    return (
      <group position={[x, baseY, z]} scale={[scale, scale, scale]}>
        {/* 레고 테크닉/브릭 마디형 곡선 야자수 기둥 */}
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[i * 0.07, 0.24 + i * 0.42, -i * 0.02]} rotation={[0, 0, -0.06 * i]} castShadow>
            <cylinderGeometry args={[0.17 - i * 0.015, 0.21 - i * 0.015, 0.44, 10]} />
            <meshPhysicalMaterial color={i % 2 === 0 ? '#8B5A2B' : '#7C4728'} {...ABS_MAT} />
          </mesh>
        ))}
        <group ref={swayRef} position={[0.32, 2.25, -0.08]}>
          {[[0.13, -0.06, 0.08], [-0.11, -0.08, 0.09], [0.02, -0.07, -0.12]].map(([cx, cy, cz], ci) => (
            <mesh key={ci} position={[cx, cy, cz]} castShadow><sphereGeometry args={[0.10, 10, 10]} /><meshPhysicalMaterial color="#5C3A21" {...ABS_MAT} /></mesh>
          ))}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const ang = (i * Math.PI * 2) / 7;
            return (
              <group key={i} rotation={[0, ang, 0]}>
                <RoundedBox args={[0.92, 0.07, 0.28]} position={[0.48, -0.06, 0]} rotation={[0, 0, -0.34]} radius={0.025} castShadow>
                  <meshPhysicalMaterial color={i % 2 === 0 ? '#237841' : '#4B9F4A'} {...ABS_MAT} />
                </RoundedBox>
                <mesh position={[0.55, -0.04, 0]} rotation={[0, 0, -0.34]}>
                  <cylinderGeometry args={[0.07, 0.07, 0.05, 8]} />
                  <meshPhysicalMaterial color="#4B9F4A" {...ABS_MAT} />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>
    );
  }

  if (variant === 'pine' || variant === 'snow_pine') {
    const isSnow = variant === 'snow_pine';
    return (
      <group position={[x, baseY, z]} scale={[scale, scale, scale]}>
        <RoundedBox args={[0.46, 0.16, 0.46]} position={[0, 0.08, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#5B321A" {...ABS_MAT} /></RoundedBox>
        <mesh position={[0, 0.50, 0]} castShadow><cylinderGeometry args={[0.16, 0.22, 0.85, 10]} /><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></mesh>
        <group ref={swayRef} position={[0, 0.82, 0]}>
          {[
            { y: 0.12, w: 1.48, col: '#14532D' },
            { y: 0.46, w: 1.24, col: '#166534' },
            { y: 0.80, w: 0.98, col: '#15803D' },
            { y: 1.14, w: 0.72, col: isSnow ? '#E2E8F0' : '#237841' },
            { y: 1.44, w: 0.44, col: isSnow ? '#FFFFFF' : '#4B9F4A' }
          ].map((tier, ti) => (
            <group key={ti} position={[0, tier.y, 0]} rotation={[0, ti * 0.4, 0]}>
              <RoundedBox args={[tier.w, 0.22, tier.w * 0.46]} radius={0.025} castShadow receiveShadow><meshPhysicalMaterial color={tier.col} {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[tier.w * 0.46, 0.22, tier.w]} radius={0.025} castShadow receiveShadow><meshPhysicalMaterial color={tier.col} {...ABS_MAT} /></RoundedBox>
              {isSnow && ti < 3 && (
                <RoundedBox args={[tier.w * 0.88, 0.06, tier.w * 0.36]} position={[0, 0.12, 0]} radius={0.015}><meshPhysicalMaterial color="#FFFFFF" {...ABS_MAT} /></RoundedBox>
              )}
            </group>
          ))}
          <mesh position={[0, 1.66, 0]} castShadow><coneGeometry args={[0.18, 0.28, 8]} /><meshPhysicalMaterial color={isSnow ? '#FFFFFF' : '#4B9F4A'} {...ABS_MAT} /></mesh>
        </group>
      </group>
    );
  }

  // 레고 보태니컬(Botanical) 다층 잎 플레이트 + 뿌리/가지 + 스터드 트리 (image_41fd26.jpg 스타일)
  const isSakura = variant === 'sakura';
  const leafColors = isSakura
    ? ['#F472B6', '#F9A8D4', '#FBCFE8', '#EC4899', '#FFFFFF']
    : ['#15803D', '#237841', '#4B9F4A', '#166534', '#84CC16'];

  const leafPlates = [
    // 하단 넓게 퍼진 잎 플레이트 층
    { p: [0, 0.0, 0], s: [1.55, 0.14, 1.35], c: leafColors[0] },
    { p: [-0.52, 0.10, 0.38], s: [0.85, 0.14, 0.78], c: leafColors[1] },
    { p: [0.54, 0.12, -0.34], s: [0.88, 0.14, 0.82], c: leafColors[2] },
    { p: [-0.38, 0.14, -0.48], s: [0.78, 0.14, 0.72], c: leafColors[3] },
    { p: [0.42, 0.10, 0.44], s: [0.76, 0.14, 0.76], c: leafColors[1] },
    // 중단 레이어
    { p: [0, 0.26, 0], s: [1.28, 0.15, 1.15], c: leafColors[1] },
    { p: [-0.36, 0.36, 0.22], s: [0.72, 0.14, 0.68], c: leafColors[2] },
    { p: [0.38, 0.38, -0.18], s: [0.74, 0.14, 0.66], c: leafColors[0] },
    // 상단 크라운
    { p: [0, 0.50, 0.04], s: [0.88, 0.15, 0.84], c: leafColors[2] },
    { p: [0.06, 0.64, -0.04], s: [0.54, 0.13, 0.54], c: leafColors[4] }
  ];

  return (
    <group position={[x, baseY, z]} scale={[scale, scale, scale]}>
      {/* 뿌리 4방향 경사 브릭 */}
      {[0, 1, 2, 3].map((ri) => (
        <group key={ri} rotation={[0, (ri * Math.PI) / 2 + 0.4, 0]}>
          <RoundedBox args={[0.24, 0.24, 0.42]} position={[0, 0.12, 0.22]} rotation={[0.35, 0, 0]} radius={0.02} castShadow>
            <meshPhysicalMaterial color="#5B321A" {...ABS_MAT} />
          </RoundedBox>
        </group>
      ))}
      {/* 줄기 + Y자 뻗은 레고 가지 3개 */}
      <mesh position={[0, 0.62, 0]} castShadow><cylinderGeometry args={[0.18, 0.25, 1.10, 10]} /><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></mesh>
      <RoundedBox args={[0.16, 0.62, 0.16]} position={[-0.28, 1.18, 0.14]} rotation={[0.2, 0, 0.58]} radius={0.02} castShadow><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox>
      <RoundedBox args={[0.16, 0.64, 0.16]} position={[0.30, 1.22, -0.12]} rotation={[-0.18, 0, -0.56]} radius={0.02} castShadow><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox>
      <RoundedBox args={[0.14, 0.52, 0.14]} position={[0.04, 1.24, 0.24]} rotation={[0.52, 0, -0.1]} radius={0.02} castShadow><meshPhysicalMaterial color="#5B321A" {...ABS_MAT} /></RoundedBox>

      {/* 다층 레고 잎 플레이트 + 상단 스터드 + 1x1 꽃 브릭 */}
      <group ref={swayRef} position={[0, 1.48, 0]}>
        {leafPlates.map((lp, idx) => (
          <group key={idx} position={lp.p}>
            <RoundedBox args={lp.s} radius={0.028} castShadow receiveShadow>
              <meshPhysicalMaterial color={lp.c} {...ABS_MAT} />
            </RoundedBox>
            {/* 레고 플레이트 상단 스터드 2개 */}
            <mesh position={[-lp.s[0] * 0.24, lp.s[1] / 2 + 0.035, 0]}>
              <cylinderGeometry args={[0.085, 0.085, 0.06, 8]} />
              <meshPhysicalMaterial color={lp.c} {...ABS_MAT} />
            </mesh>
            <mesh position={[lp.s[0] * 0.24, lp.s[1] / 2 + 0.035, 0]}>
              <cylinderGeometry args={[0.085, 0.085, 0.06, 8]} />
              <meshPhysicalMaterial color={lp.c} {...ABS_MAT} />
            </mesh>
          </group>
        ))}
        {/* 1x1 원형 꽃/열매 스터드 장식 */}
        {[[-0.64, 0.20, 0.44], [0.62, 0.22, -0.38], [0.0, 0.74, 0.06], [-0.42, 0.46, 0.28], [0.46, 0.20, 0.48]].map(([fx, fy, fz], fi) => (
          <mesh key={fi} position={[fx, fy, fz]}>
            <cylinderGeometry args={[0.085, 0.085, 0.07, 8]} />
            <meshPhysicalMaterial color={isSakura ? '#FFFFFF' : fi % 2 === 0 ? '#FACC15' : '#FB7185'} {...ABS_MAT} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// 4. 정품 LEGO ABS 브릭 파츠 렌더러 -> LegoBrickCore.js (AuthenticLegoBrick3D) 사용

// =====================================================================
// 5. 파편 · 물보라 · 조이스틱 · 카메라 브릿지
// =====================================================================
function BrickBurstParticles({ bursts }) {
  const groupRef = useRef();
  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child) => {
      if (!child.userData.vel) return;
      child.position.x += child.userData.vel[0] * delta;
      child.position.y += child.userData.vel[1] * delta;
      child.position.z += child.userData.vel[2] * delta;
      child.userData.vel[1] -= 14 * delta;
      child.rotation.x += delta * 6;
      child.rotation.z += delta * 5;
      child.scale.multiplyScalar(0.95);
    });
  });

  return (
    <group ref={groupRef}>
      {bursts.flatMap((b) =>
        b.pieces.map((p, i) => (
          <mesh key={`${b.id}_${i}`} position={[b.x, b.y, b.z]} userData={{ vel: [...p.vel] }}>
            {b.isWater ? <cylinderGeometry args={[0.09, 0.09, 0.07, 10]} /> : <boxGeometry args={[0.14, 0.10, 0.14]} />}
            <meshPhysicalMaterial color={b.color} roughness={0.1} clearcoat={0.9} transparent={Boolean(b.isWater)} opacity={b.isWater ? 0.78 : 1} />
          </mesh>
        ))
      )}
    </group>
  );
}

function WaterRippleRing({ playerPosRef, isSwimming }) {
  const ring1Ref = useRef(), ring2Ref = useRef();
  useFrame(({ clock }) => {
    if (!isSwimming || !ring1Ref.current || !ring2Ref.current) return;
    const [px, py, pz] = playerPosRef.current;
    const t1 = (clock.elapsedTime * 1.4) % 1, t2 = (clock.elapsedTime * 1.4 + 0.5) % 1;
    ring1Ref.current.position.set(px, py + 0.22, pz);
    ring1Ref.current.scale.set(0.5 + t1 * 1.4, 0.5 + t1 * 1.4, 1);
    ring1Ref.current.material.opacity = (1 - t1) * 0.65;
    ring2Ref.current.position.set(px, py + 0.22, pz);
    ring2Ref.current.scale.set(0.5 + t2 * 1.4, 0.5 + t2 * 1.4, 1);
    ring2Ref.current.material.opacity = (1 - t2) * 0.65;
  });
  if (!isSwimming) return null;
  return (
    <group>
      <mesh ref={ring1Ref} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.36, 0.44, 24]} /><meshBasicMaterial color="#E0F2FE" transparent opacity={0.6} depthWrite={false} /></mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.36, 0.44, 24]} /><meshBasicMaterial color="#BAE6FD" transparent opacity={0.6} depthWrite={false} /></mesh>
    </group>
  );
}

function AnalogJoystick({ joyVecRef }) {
  const baseRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeIdRef = useRef(null);

  const updateFromClient = (clientX, clientY) => {
    if (!baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2, maxR = rect.width * 0.36;
    let dx = clientX - cx, dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    setKnob({ x: dx, y: dy });
    joyVecRef.current = { x: dx / maxR, z: dy / maxR };
  };

  const reset = () => { activeIdRef.current = null; setKnob({ x: 0, y: 0 }); joyVecRef.current = { x: 0, z: 0 }; };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => { e.stopPropagation(); activeIdRef.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); updateFromClient(e.clientX, e.clientY); }}
      onPointerMove={(e) => { if (activeIdRef.current !== e.pointerId) return; e.stopPropagation(); updateFromClient(e.clientX, e.clientY); }}
      onPointerUp={(e) => { if (activeIdRef.current === e.pointerId) { e.stopPropagation(); reset(); } }}
      onPointerCancel={reset}
      className="absolute bottom-24 left-4 z-20 w-24 h-24 rounded-full bg-slate-900/55 border-2 border-white/25 backdrop-blur-sm flex items-center justify-center touch-none select-none shadow-xl"
    >
      <div style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} className="w-10 h-10 rounded-full bg-amber-400/95 border-2 border-white shadow-lg pointer-events-none" />
    </div>
  );
}

const _camOffsetScratch = new THREE.Vector3();
function CameraActionBridge({ controlsRef, playerPosRef, playerRotRef, camCommandRef }) {
  const { camera } = useThree();
  useFrame(() => {
    const cmd = camCommandRef.current;
    if (!cmd || !controlsRef.current) return;
    camCommandRef.current = null;
    const [px, py, pz] = playerPosRef.current;
    const ctrl = controlsRef.current;
    if (cmd.type === 'behind') {
      const rot = playerRotRef.current;
      camera.position.set(px - Math.sin(rot) * 6.5, py + 4.8, pz - Math.cos(rot) * 6.5);
      ctrl.target.set(px, py + 1.0, pz);
      ctrl.update();
    } else if (cmd.type === 'wide') {
      camera.position.set(px, py + 15.5, pz + 18.5);
      ctrl.target.set(px, py + 1.0, pz);
      ctrl.update();
    } else if (cmd.type === 'iso') {
      camera.position.set(px + 10.5, py + 10.5, pz + 10.5);
      ctrl.target.set(px, py + 0.9, pz);
      ctrl.update();
    } else if (cmd.type === 'zoom') {
      _camOffsetScratch.subVectors(camera.position, ctrl.target);
      _camOffsetScratch.setLength(THREE.MathUtils.clamp(_camOffsetScratch.length() * cmd.factor, 2.2, 52));
      camera.position.copy(ctrl.target).add(_camOffsetScratch);
      ctrl.update();
    }
  });
  return null;
}

// =====================================================================
// 6. LEGO 6종 정밀 작물
// =====================================================================
function GrowingCrop3D({ crop, mode, onWaterCrop, onHarvest, onRemove }) {
  const meta = CROP_MAP_META[crop.type] || CROP_CATALOG[0];
  const swayRef = useRef();
  const ripeRef = useRef(false);
  const [isRipe, setIsRipe] = useState(() => {
    const el = (Date.now() - (crop.plantedAt || 0)) / 1000;
    return Boolean(crop.watered && el >= meta.growSec);
  });

  useFrame(({ clock }) => {
    const elapsed = (Date.now() - (crop.plantedAt || 0)) / 1000;
    const rawProgress = Math.min(1, Math.max(0, elapsed / meta.growSec));
    const progress = crop.watered ? rawProgress : Math.min(0.35, rawProgress);
    const gs = 0.30 + progress * 0.70;
    if (swayRef.current) {
      swayRef.current.scale.set(gs, gs, gs);
      swayRef.current.rotation.z = Math.sin(clock.elapsedTime * 2.1 + crop.x * 0.9 + crop.z * 0.5) * 0.045;
    }
    const nowRipe = Boolean(crop.watered && progress >= 1);
    if (nowRipe !== ripeRef.current) {
      ripeRef.current = nowRipe;
      setIsRipe(nowRipe);
    }
  });

  return (
    <group
      position={[crop.x, crop.y - 0.5, crop.z]}
      onClick={(e) => {
        e.stopPropagation();
        if (mode === 'break') onRemove(crop.id);
        else if (mode === 'water') onWaterCrop(crop);
        else if (isRipe) onHarvest(crop);
        else if (!crop.watered) onWaterCrop(crop);
      }}
    >
      <group ref={swayRef} scale={[0.35, 0.35, 0.35]}>
        <SafeLegoGlb
          url={crop.type === 'sunflower' ? '/models/plants/sunflower.glb' : `/models/crops/${crop.type}.glb`}
          scale={1.0}
        />
      </group>
      {!crop.watered && <mesh position={[0, 0.88, 0]}><coneGeometry args={[0.075, 0.16, 6]} /><meshBasicMaterial color="#2BA8E0" /></mesh>}
      {isRipe && <mesh position={[0, 1.18, 0]}><octahedronGeometry args={[0.09, 0]} /><meshBasicMaterial color="#F2CD37" /></mesh>}
    </group>
  );
}

// =====================================================================
// 7. 18종 LEGO 동물 (블렌더 GLB 자동 연결 + 폴백 유지)
// =====================================================================
function RoamingAnimal3D({ animal, blockMap, legoPieces, propsList, biome, mode, onPet, onRemove }) {
  const meta = ANIMAL_MAP_META[animal.type] || ANIMAL_CATALOG[0];
  const groupRef = useRef();
  const stateRef = useRef({ x: animal.x, z: animal.z, dirX: 0, dirZ: 0, timer: Math.random() * 2 });

  useFrame(({ clock }, delta) => {
    const st = stateRef.current;
    st.timer -= delta;
    if (st.timer <= 0) {
      if (Math.random() < 0.45) { st.dirX = 0; st.dirZ = 0; st.timer = 1.6 + Math.random() * 2; }
      else { const ang = Math.random() * Math.PI * 2; st.dirX = Math.cos(ang); st.dirZ = Math.sin(ang); st.timer = 1.8 + Math.random() * 2.2; }
    }
    const speed = animal.type === 'rabbit' || animal.type === 'fox' || animal.type === 'horse' ? 1.45 : animal.type === 'elephant' || animal.type === 'crocodile' ? 0.65 : 0.9;
    const nx = st.x + st.dirX * speed * delta, nz = st.z + st.dirZ * speed * delta;
    if (Math.hypot(nx - animal.x, nz - animal.z) < 4.5) {
      const surf = getSurfaceInfo(blockMap, nx, nz, legoPieces, biome, propsList);
      if (!surf.isWater) { st.x = nx; st.z = nz; }
      else { st.dirX *= -1; st.dirZ *= -1; }
    } else { st.dirX *= -1; st.dirZ *= -1; }

    if (groupRef.current) {
      const surf = getSurfaceInfo(blockMap, st.x, st.z, legoPieces, biome, propsList);
      const moving = st.dirX !== 0 || st.dirZ !== 0;
      const hop = moving ? Math.abs(Math.sin(clock.elapsedTime * 7.5)) * (animal.type === 'rabbit' ? 0.22 : 0.08) : 0;
      groupRef.current.position.set(st.x, surf.y + hop, st.z);
      if (moving) groupRef.current.rotation.y = Math.atan2(st.dirX, st.dirZ);
    }
  });

  const sc = (meta.scale || 0.9) * (1 + Math.min(0.28, ((animal.level || 1) - 1) * 0.06));
  const t = animal.type;

  const isSheep = t === 'sheep';
  const isChick = t === 'chick' || t === 'penguin';
  const isLongNeck = t === 'giraffe';
  const isElephant = t === 'elephant';
  const isLion = t === 'lion';
  const isRabbit = t === 'rabbit';
  const isDogOrFox = t === 'dog' || t === 'fox' || t === 'cat' || t === 'tiger';

  return (
    <group ref={groupRef} position={[animal.x, 0.5, animal.z]} scale={[sc, sc, sc]} onClick={(e) => { e.stopPropagation(); if (mode === 'break') onRemove(animal.id); else onPet(animal, meta); }}>
      {isChick ? (
        <group>
          <mesh position={[0, 0.24, 0]} scale={[1, 0.92, 1.15]} castShadow><sphereGeometry args={[0.20, 14, 12]} /><meshPhysicalMaterial color={meta.bodyColor} {...ABS_MAT} /></mesh>
          <mesh position={[0, 0.42, 0.10]} castShadow><sphereGeometry args={[0.14, 14, 12]} /><meshPhysicalMaterial color={meta.headColor} {...ABS_MAT} /></mesh>
          {/* 부리 & 날개 & 눈 */}
          <mesh position={[0, 0.40, 0.25]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.045, 0.10, 8]} /><meshPhysicalMaterial color="#F97316" {...ABS_MAT} /></mesh>
          {[-0.06, 0.06].map((ex, ei) => (<mesh key={ei} position={[ex, 0.45, 0.22]}><sphereGeometry args={[0.022, 8, 8]} /><meshBasicMaterial color="#18181B" /></mesh>))}
          {[-0.19, 0.19].map((wx, wi) => (<mesh key={wi} position={[wx, 0.26, 0]} rotation={[0, 0, wi === 0 ? 0.35 : -0.35]} scale={[0.35, 0.85, 1.1]}><sphereGeometry args={[0.12, 10, 8]} /><meshPhysicalMaterial color={meta.bodyColor} {...ABS_MAT} /></mesh>))}
          {[-0.07, 0.07].map((fx, fi) => (<mesh key={fi} position={[fx, 0.05, 0]}><cylinderGeometry args={[0.02, 0.03, 0.10, 8]} /><meshPhysicalMaterial color="#F97316" {...ABS_MAT} /></mesh>))}
        </group>
      ) : (
        <group>
          {/* 곡면 레고 바디 (양은 복슬복슬 구름 양털, 일반 동물은 캡슐 곡면) */}
          {isSheep ? (
            <group position={[0, 0.38, 0]}>
              <mesh scale={[1.05, 0.9, 1.25]} castShadow><dodecahedronGeometry args={[0.28, 1]} /><meshPhysicalMaterial color="#F8FAFC" {...ABS_MAT} /></mesh>
              {[[-0.16, 0.06, 0.14], [0.16, 0.06, 0.14], [-0.14, 0.06, -0.16], [0.14, 0.06, -0.16]].map(([wx, wy, wz], wi) => (
                <mesh key={wi} position={[wx, wy, wz]} castShadow><sphereGeometry args={[0.15, 10, 10]} /><meshPhysicalMaterial color="#FFFFFF" {...ABS_MAT} /></mesh>
              ))}
            </group>
          ) : (
            <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <capsuleGeometry args={[0.22, 0.34, 8, 14]} />
              <meshPhysicalMaterial color={meta.bodyColor} {...ABS_MAT} />
            </mesh>
          )}

          {/* 기린 목 */}
          {isLongNeck && (
            <mesh position={[0, 0.72, 0.26]} rotation={[0.22, 0, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.12, 0.62, 10]} />
              <meshPhysicalMaterial color={meta.bodyColor} {...ABS_MAT} />
            </mesh>
          )}

          {/* 머리 + 주둥이 + 눈 + 귀 */}
          <group position={[0, isLongNeck ? 1.02 : 0.56, isLongNeck ? 0.36 : 0.38]}>
            <mesh castShadow><sphereGeometry args={[0.18, 14, 12]} /><meshPhysicalMaterial color={meta.headColor} {...ABS_MAT} /></mesh>
            {/* 주둥이 */}
            <mesh position={[0, -0.04, 0.16]} scale={[1, 0.78, 1]} castShadow>
              <sphereGeometry args={[0.095, 12, 10]} />
              <meshPhysicalMaterial color={isSheep ? '#334155' : '#FEF3C7'} {...ABS_MAT} />
            </mesh>
            {/* 코 */}
            <mesh position={[0, -0.01, 0.245]}><sphereGeometry args={[0.032, 8, 8]} /><meshBasicMaterial color="#18181B" /></mesh>
            {/* 반짝이는 눈 2개 */}
            {[-0.075, 0.075].map((ex, ei) => (
              <group key={ei} position={[ex, 0.04, 0.145]}>
                <mesh><sphereGeometry args={[0.028, 10, 10]} /><meshBasicMaterial color="#18181B" /></mesh>
                <mesh position={[0.008, 0.01, 0.022]}><sphereGeometry args={[0.009, 6, 6]} /><meshBasicMaterial color="#FFFFFF" /></mesh>
              </group>
            ))}
            {/* 귀 (토끼는 긴 귀, 코끼리는 큰 부채 귀, 강아지/양/고양이 맞춤 귀) */}
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * (isElephant ? 0.22 : 0.13), isRabbit ? 0.24 : isDogOrFox ? 0.14 : 0.06, isElephant ? -0.02 : -0.01]}
                rotation={[0, 0, side * (isRabbit ? -0.15 : isElephant ? -0.25 : -0.45)]}
                scale={isElephant ? [0.4, 1.3, 1.1] : isRabbit ? [0.45, 1.8, 0.4] : [0.55, 0.95, 0.45]}
                castShadow
              >
                <sphereGeometry args={[0.11, 10, 10]} />
                <meshPhysicalMaterial color={meta.headColor} {...ABS_MAT} />
              </mesh>
            ))}
            {/* 사자 갈기 */}
            {isLion && (
              <mesh position={[0, 0, -0.04]} castShadow>
                <torusGeometry args={[0.19, 0.075, 10, 16]} />
                <meshPhysicalMaterial color="#9A3412" {...ABS_MAT} />
              </mesh>
            )}
            {/* 코끼리 긴 코 */}
            {isElephant && (
              <mesh position={[0, -0.12, 0.24]} rotation={[0.45, 0, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.065, 0.34, 10]} />
                <meshPhysicalMaterial color={meta.headColor} {...ABS_MAT} />
              </mesh>
            )}
          </group>

          {/* 4개 원통형 다리 & 발굽 */}
          {[[-0.14, 0.20], [0.14, 0.20], [-0.14, -0.20], [0.14, -0.20]].map(([lx, lz], i) => (
            <group key={i} position={[lx, 0.14, lz]}>
              <mesh castShadow><cylinderGeometry args={[0.055, 0.050, 0.26, 10]} /><meshPhysicalMaterial color={isSheep ? '#1E293B' : meta.bodyColor} {...ABS_MAT} /></mesh>
            </group>
          ))}

          {/* 레고 크리에이터 시그니처 등 스터드 2개 */}
          {!isSheep && (
            <>
              <mesh position={[0, 0.61, 0.08]}><cylinderGeometry args={[0.075, 0.075, 0.05, 10]} /><meshPhysicalMaterial color={meta.bodyColor} {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.61, -0.10]}><cylinderGeometry args={[0.075, 0.075, 0.05, 10]} /><meshPhysicalMaterial color={meta.bodyColor} {...ABS_MAT} /></mesh>
            </>
          )}
          {/* 코끼리 상아 2개 */}
          {isElephant && [-0.09, 0.09].map((tx, ti) => (
            <mesh key={ti} position={[tx, 0.44, 0.62]} rotation={[0.9, 0, ti === 0 ? 0.15 : -0.15]} castShadow>
              <coneGeometry args={[0.032, 0.22, 8]} />
              <meshPhysicalMaterial color="#FFFFFF" {...ABS_MAT} />
            </mesh>
          ))}

          {/* 꼬리 */}
          <mesh position={[0, 0.44, -0.38]} rotation={[-0.6, 0, 0]} castShadow>
            <capsuleGeometry args={[0.035, 0.14, 6, 8]} />
            <meshPhysicalMaterial color={meta.headColor} {...ABS_MAT} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function SwimmingFish3D({ fish }) {
  const meta = FISH_META_MAP[fish.type] || FISH_CATALOG[0];
  const groupRef = useRef(), tailRef = useRef(), stRef = useRef({ z: fish.z, dir: fish.dir || 1 });
  useFrame(({ clock }, delta) => {
    const st = stRef.current;
    st.z += st.dir * delta * 0.85;
    const [minZ, maxZ] = fish.rangeZ || [-7, 7];
    if (st.z > maxZ) { st.z = maxZ; st.dir = -1; }
    if (st.z < minZ) { st.z = minZ; st.dir = 1; }
    if (groupRef.current) {
      groupRef.current.position.set(
        fish.x + Math.sin(clock.elapsedTime * 1.4 + fish.z) * 0.32,
        0.34 + Math.sin(clock.elapsedTime * 2.8 + fish.x) * 0.04,
        st.z
      );
      groupRef.current.rotation.y = st.dir > 0 ? 0 : Math.PI;
    }
    if (tailRef.current) tailRef.current.rotation.y = Math.sin(clock.elapsedTime * 11) * 0.48;
  });
  const s = (meta.size || 0.95) * 1.05;
  return (
    <group ref={groupRef} position={[fish.x, 0.34, fish.z]} scale={[s, s, s]}>
      {/* 유선형 물고기 몸통 + 등지느러미 + 눈 + 꼬리지느러미 */}
      <mesh scale={[0.55, 0.72, 1.35]}><sphereGeometry args={[0.17, 12, 10]} /><meshPhysicalMaterial color={meta.body} roughness={0.12} clearcoat={0.95} /></mesh>
      <mesh position={[0, 0.13, -0.02]} rotation={[-0.35, 0, 0]}><coneGeometry args={[0.04, 0.14, 4]} /><meshPhysicalMaterial color={meta.tail} {...ABS_MAT} /></mesh>
      {[-0.075, 0.075].map((ex, i) => (<mesh key={i} position={[ex, 0.03, 0.14]}><sphereGeometry args={[0.022, 8, 8]} /><meshBasicMaterial color="#18181B" /></mesh>))}
      <group ref={tailRef} position={[0, 0, -0.22]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.28, 1, 1.2]}><coneGeometry args={[0.14, 0.20, 4]} /><meshPhysicalMaterial color={meta.tail} roughness={0.14} clearcoat={0.9} /></mesh>
      </group>
    </group>
  );
}

// ★ 물속 연잎 · 연꽃 · 추가 잉어/열대어 생태계 (물 타일 자동 감지)
function WaterEcosystem3D({ blockMap }) {
  const { pads, extraFish } = useMemo(() => {
    const waterTiles = [];
    Object.entries(blockMap || {}).forEach(([k, type]) => {
      if (type === 'water') {
        const [x, y, z] = k.split(',').map(Number);
        if (y === 0) waterTiles.push({ x, z });
      }
    });
    const padList = [];
    const fishList = [];
    waterTiles.forEach((wt, idx) => {
      const h = Math.abs(wt.x * 37 + wt.z * 17) % 11;
      if (h === 0 && padList.length < 18) {
        padList.push({
          id: `pad_${wt.x}_${wt.z}`,
          x: wt.x + ((idx % 3) - 1) * 0.14,
          z: wt.z + (((idx + 1) % 3) - 1) * 0.14,
          hasLotus: (wt.x + wt.z) % 2 === 0,
          lotusColor: (wt.x * 3 + wt.z) % 3 === 0 ? '#FFFFFF' : '#F472B6',
          rot: (idx * 1.1) % (Math.PI * 2)
        });
      }
      if (h === 3 && fishList.length < 10) {
        const fMeta = FISH_CATALOG[fishList.length % FISH_CATALOG.length];
        fishList.push({
          id: `auto_fish_${wt.x}_${wt.z}`,
          type: fMeta.id,
          x: wt.x,
          z: wt.z,
          dir: fishList.length % 2 === 0 ? 1 : -1,
          rangeZ: [wt.z - 2.5, wt.z + 2.5]
        });
      }
    });
    return { pads: padList, extraFish: fishList };
  }, [blockMap]);

  return (
    <group>
      {pads.map((p) => (
        <group key={p.id} position={[p.x, 0.505, p.z]} rotation={[0, p.rot, 0]}>
          {/* V자 홈이 파인 둥근 연잎 */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[0.34, 16, 0.25, Math.PI * 1.85]} />
            <meshPhysicalMaterial color="#16A34A" {...ABS_MAT} side={THREE.DoubleSide} />
          </mesh>
          {/* 다층 곡선 꽃잎 연꽃 */}
          {p.hasLotus && (
            <group position={[0, 0.05, 0]}>
              {[0, 1, 2, 3, 4, 5].map((pi) => {
                const a = (pi / 6) * Math.PI * 2;
                return (
                  <mesh key={pi} position={[Math.cos(a) * 0.08, 0.04, Math.sin(a) * 0.08]} rotation={[0.55, -a, 0]} scale={[0.55, 1.2, 0.35]}>
                    <sphereGeometry args={[0.09, 8, 8]} />
                    <meshPhysicalMaterial color={p.lotusColor} {...ABS_MAT} />
                  </mesh>
                );
              })}
              <mesh position={[0, 0.06, 0]}><sphereGeometry args={[0.055, 10, 10]} /><meshPhysicalMaterial color="#FACC15" {...ABS_MAT} /></mesh>
            </group>
          )}
        </group>
      ))}
      {extraFish.map((ef) => <SwimmingFish3D key={ef.id} fish={ef} />)}
    </group>
  );
}

function TreasureChest3D({ chest, opened, onOpen }) {
  const glowRef = useRef();
  useFrame(({ clock }) => { if (glowRef.current && !opened) { glowRef.current.position.y = 0.85 + Math.sin(clock.elapsedTime * 3.5) * 0.12; glowRef.current.rotation.y = clock.elapsedTime * 2; } });
  return (
    <group position={[chest.x, chest.y - 0.5, chest.z]} onClick={(e) => { e.stopPropagation(); if (!opened) onOpen(chest); }}>
      <RoundedBox args={[0.78, 0.48, 0.56]} position={[0, 0.24, 0]} radius={0.025} castShadow><meshPhysicalMaterial color={opened ? '#5B321A' : '#7C4728'} {...ABS_MAT} /></RoundedBox>
      <RoundedBox args={[0.82, 0.12, 0.60]} position={[0, opened ? 0.58 : 0.48, opened ? -0.18 : 0]} rotation={[opened ? -0.8 : 0, 0, 0]} radius={0.02}><meshPhysicalMaterial color="#F2CD37" metalness={0.45} roughness={0.14} clearcoat={0.9} /></RoundedBox>
      {!opened && (<mesh ref={glowRef} position={[0, 0.85, 0]}><octahedronGeometry args={[0.15, 0]} /><meshBasicMaterial color="#F2CD37" /></mesh>)}
    </group>
  );
}
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

// =====================================================================
// 8. 46종 기존 소품 + 126종 블렌더 GLB 통합 렌더러
// =====================================================================
function WorldProp3D({ prop, propsList, mode, isNight, onToggleDoor, onRemoveProp }) {
  const flameMainRef = useRef();
  const flameLRef = useRef();
  const flameRRef = useRef();
  const sparkRef = useRef();
  const windmillBladeRef = useRef();
  const fountainJetRef = useRef();
  const isFence = prop.type === 'fence_wood' || prop.type === 'fence_log' || prop.type === 'fence_stone';
  const conn = useMemo(() => (isFence ? getFenceConnections(prop, propsList) : null), [isFence, prop, propsList]);
  const hasAnyConn = conn && (conn.n || conn.s || conn.e || conn.w);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + prop.x * 0.7;
    if (flameMainRef.current) {
      const s = 0.92 + Math.sin(t * 12) * 0.14;
      flameMainRef.current.scale.set(s, 0.95 + Math.cos(t * 10) * 0.22, s);
      flameMainRef.current.rotation.y = Math.sin(t * 5) * 0.22;
    }
    if (flameLRef.current) flameLRef.current.scale.y = 0.88 + Math.sin(t * 14 + 1.1) * 0.24;
    if (flameRRef.current) flameRRef.current.scale.y = 0.88 + Math.cos(t * 13 + 2.0) * 0.24;
    if (sparkRef.current) {
      sparkRef.current.position.y = 0.42 + ((t * 0.65) % 0.65);
      sparkRef.current.rotation.y = t * 2.4;
    }
    if (windmillBladeRef.current) windmillBladeRef.current.rotation.z -= delta * 1.15;
    if (fountainJetRef.current) {
      fountainJetRef.current.scale.y = 0.88 + Math.sin(t * 6.5) * 0.16;
    }
  });

  const renderFenceRail = (dx, dz, isStone, isLog) => {
    const rotY = dx !== 0 ? 0 : Math.PI / 2, px = dx * 0.26, pz = dz * 0.26;
    if (isStone) return <RoundedBox key={`${dx}_${dz}`} args={[0.52, 0.54, 0.18]} position={[px, 0.27, pz]} rotation={[0, rotY, 0]} radius={0.02}><meshPhysicalMaterial color="#A0A5A9" {...ABS_MAT} /></RoundedBox>;
    return (
      <group key={`${dx}_${dz}`} position={[px, 0, pz]} rotation={[0, rotY, 0]}>
        <RoundedBox args={[0.52, 0.11, 0.08]} position={[0, 0.64, 0]} radius={0.015}><meshPhysicalMaterial color={isLog ? '#6F3E21' : '#C67B42'} {...ABS_MAT} /></RoundedBox>
        <RoundedBox args={[0.52, 0.11, 0.08]} position={[0, 0.32, 0]} radius={0.015}><meshPhysicalMaterial color={isLog ? '#6F3E21' : '#C67B42'} {...ABS_MAT} /></RoundedBox>
      </group>
    );
  };

  const glbUrl = prop.glbUrl || PROP_GLB_MAP[prop.type];

  return (
    <group
      position={[prop.x, prop.y - 0.5, prop.z]}
      rotation={[0, isFence && hasAnyConn ? 0 : (prop.rot || 0), 0]}
      onClick={(e) => { e.stopPropagation(); if (mode === 'break') onRemoveProp(prop.id); else if (prop.type === 'door') onToggleDoor(prop.id); }}
    >
      {glbUrl ? (
        <SafeLegoGlb url={glbUrl} scale={prop.scale || 0.88} />
      ) : (
        <>
          {prop.type === 'traffic_light' && (
            <group>
              <RoundedBox args={[0.32, 0.12, 0.32]} position={[0, 0.06, 0]} radius={0.02}><meshPhysicalMaterial color="#334155" {...ABS_MAT} /></RoundedBox>
              <mesh position={[0, 1.02, 0]} castShadow><cylinderGeometry args={[0.055, 0.065, 1.92, 10]} /><meshPhysicalMaterial color="#1E293B" {...ABS_MAT} /></mesh>
              <RoundedBox args={[0.24, 0.68, 0.22]} position={[0, 1.94, 0]} radius={0.025} castShadow><meshPhysicalMaterial color="#18181B" {...ABS_MAT} /></RoundedBox>
              {[[2.14, '#EF4444'], [1.94, '#FACC15'], [1.74, '#22C55E']].map(([ly, col], i) => (
                <mesh key={i} position={[0, ly, 0.115]}><circleGeometry args={[0.065, 12]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.6} /></mesh>
              ))}
            </group>
          )}

          {prop.type === 'street_lamp' && (
            <group>
              <RoundedBox args={[0.34, 0.14, 0.34]} position={[0, 0.07, 0]} radius={0.02}><meshPhysicalMaterial color="#1E293B" {...ABS_MAT} /></RoundedBox>
              <mesh position={[0, 1.12, 0]} castShadow><cylinderGeometry args={[0.05, 0.075, 2.04, 10]} /><meshPhysicalMaterial color="#18181B" {...ABS_MAT} /></mesh>
              <RoundedBox args={[0.30, 0.34, 0.30]} position={[0, 2.18, 0]} radius={0.03}><meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={isNight ? 2.4 : 0.9} /></RoundedBox>
              <mesh position={[0, 2.42, 0]}><coneGeometry args={[0.24, 0.16, 4]} /><meshPhysicalMaterial color="#18181B" {...ABS_MAT} /></mesh>
              <pointLight position={[0, 2.18, 0]} intensity={isNight ? 4.2 : 0.7} distance={isNight ? 13 : 5} color="#FEF08A" />
            </group>
          )}

          {prop.type === 'fountain' && (
            <group>
              <mesh position={[0, 0.24, 0]} castShadow receiveShadow><cylinderGeometry args={[0.92, 0.96, 0.48, 12]} /><meshPhysicalMaterial color="#CBD5E1" {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.78, 14]} /><meshPhysicalMaterial color="#38BDF8" roughness={0.05} clearcoat={1} transparent opacity={0.86} /></mesh>
              <mesh position={[0, 0.76, 0]} castShadow><cylinderGeometry args={[0.16, 0.24, 0.72, 10]} /><meshPhysicalMaterial color="#94A3B8" {...ABS_MAT} /></mesh>
              <mesh position={[0, 1.12, 0]} castShadow><cylinderGeometry args={[0.42, 0.18, 0.16, 12]} /><meshPhysicalMaterial color="#E2E8F0" {...ABS_MAT} /></mesh>
              <group ref={fountainJetRef} position={[0, 1.24, 0]}>
                <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.06, 0.14, 0.46, 10]} /><meshPhysicalMaterial color="#BAE6FD" transparent opacity={0.78} roughness={0.05} clearcoat={1} /></mesh>
              </group>
            </group>
          )}

          {prop.type === 'lego_car_red' && <LegoSpeedSupercar primaryColor="#C91A09" accentColor="#18181B" stripeColor="#F2CD37" scale={0.78} />}
          {prop.type === 'lego_car_taxi' && <LegoCitySedan bodyColor="#F2CD37" trimColor="#18181B" isTaxi={true} christmasWreath={true} scale={0.74} />}
          {prop.type === 'xmas_express_truck' && <LegoChristmasExpressTruck scale={0.72} />}
          {prop.type === 'lego_suv_xmas' && <LegoCitySUV bodyColor="#F4F6F8" trimColor="#1E293B" christmasRoof={true} scale={0.74} />}
          {prop.type === 'xmas_tree_giant' && <LegoGiantChristmasTree scale={0.78} showGifts={true} />}
          {prop.type === 'xmas_sleigh' && <LegoSantaSleighAndReindeer scale={0.78} />}
          {prop.type === 'xmas_snowman' && <LegoSnowman scale={0.86} />}
          {prop.type === 'xmas_fireplace' && <LegoChristmasFireplace scale={0.86} />}
          {prop.type === 'xmas_gifts' && <LegoGiftBoxCluster scale={0.96} />}
          {prop.type === 'xmas_candycane' && <LegoCandyCane scale={1.0} />}

          {prop.type === 'park_bench' && (
            <group>
              <RoundedBox args={[1.32, 0.09, 0.46]} position={[0, 0.36, 0.02]} radius={0.032} castShadow><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[1.32, 0.34, 0.075]} position={[0, 0.58, -0.20]} rotation={[-0.14, 0, 0]} radius={0.032} castShadow><meshPhysicalMaterial color="#9A592A" {...ABS_MAT} /></RoundedBox>
              <mesh position={[0, 0.76, -0.23]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.038, 0.038, 1.32, 14]} /><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></mesh>
              {[-0.56, 0.56].map((lx, i) => (
                <group key={i} position={[lx, 0, 0]}>
                  <RoundedBox args={[0.085, 0.46, 0.46]} position={[0, 0.23, 0]} radius={0.025} castShadow><meshPhysicalMaterial color="#18181B" {...ABS_MAT} /></RoundedBox>
                  <mesh position={[0, 0.47, 0.02]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.46, 12]} /><meshPhysicalMaterial color="#334155" metalness={0.65} roughness={0.2} /></mesh>
                </group>
              ))}
            </group>
          )}

          {prop.type === 'hydrant' && (
            <group>
              <mesh position={[0, 0.28, 0]} castShadow><cylinderGeometry args={[0.12, 0.15, 0.52, 10]} /><meshPhysicalMaterial color="#DC2626" {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.56, 0]}><sphereGeometry args={[0.12, 10, 10]} /><meshPhysicalMaterial color="#DC2626" {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.38, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 0.34, 8]} /><meshPhysicalMaterial color="#E2E8F0" {...ABS_MAT} /></mesh>
            </group>
          )}

          {prop.type === 'mailbox' && (
            <group>
              <mesh position={[0, 0.34, 0]}><cylinderGeometry args={[0.05, 0.06, 0.68, 8]} /><meshPhysicalMaterial color="#334155" {...ABS_MAT} /></mesh>
              <RoundedBox args={[0.34, 0.42, 0.28]} position={[0, 0.80, 0]} radius={0.04} castShadow><meshPhysicalMaterial color="#DC2626" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[0.20, 0.05, 0.04]} position={[0, 0.88, 0.14]} radius={0.01}><meshBasicMaterial color="#18181B" /></RoundedBox>
            </group>
          )}

          {prop.type === 'bus_stop' && (
            <group>
              <RoundedBox args={[1.60, 0.08, 0.58]} position={[0, 1.88, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#0055BF" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[1.48, 1.76, 0.06]} position={[0, 0.94, -0.24]} radius={0.015}><meshPhysicalMaterial color="#8AD8F5" transparent opacity={0.48} roughness={0.08} clearcoat={1} /></RoundedBox>
              {[-0.74, 0.74].map((px, i) => (<mesh key={i} position={[px, 0.94, -0.24]} castShadow><cylinderGeometry args={[0.045, 0.045, 1.88, 8]} /><meshPhysicalMaterial color="#334155" {...ABS_MAT} /></mesh>))}
              <RoundedBox args={[1.15, 0.08, 0.32]} position={[0, 0.36, -0.04]} radius={0.015}><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></RoundedBox>
            </group>
          )}

          {prop.type === 'cafe_stall' && (
            <group>
              <RoundedBox args={[1.48, 0.78, 0.74]} position={[0, 0.39, 0]} radius={0.025} castShadow><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[1.54, 0.08, 0.80]} position={[0, 0.80, 0]} radius={0.02}><meshPhysicalMaterial color="#F8FAFC" {...ABS_MAT} /></RoundedBox>
              {[-0.68, 0.68].map((px, i) => (<mesh key={i} position={[px, 1.24, -0.32]}><cylinderGeometry args={[0.04, 0.04, 0.96, 8]} /><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></mesh>))}
              {[-0.56, -0.28, 0, 0.28, 0.56].map((ax, i) => (
                <RoundedBox key={i} args={[0.28, 0.08, 0.92]} position={[ax, 1.68, 0.02]} rotation={[0.22, 0, 0]} radius={0.015} castShadow>
                  <meshPhysicalMaterial color={i % 2 === 0 ? '#D01012' : '#FFFFFF'} {...ABS_MAT} />
                </RoundedBox>
              ))}
            </group>
          )}

          {prop.type === 'phone_booth' && (
            <group>
              <RoundedBox args={[0.74, 0.10, 0.74]} position={[0, 0.05, 0]} radius={0.02}><meshPhysicalMaterial color="#DC2626" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[0.68, 1.62, 0.68]} position={[0, 0.90, 0]} radius={0.02}><meshPhysicalMaterial color="#8AD8F5" transparent opacity={0.44} roughness={0.06} clearcoat={1} /></RoundedBox>
              {[[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]].map(([px, pz], i) => (<RoundedBox key={i} args={[0.08, 1.74, 0.08]} position={[px, 0.92, pz]} radius={0.01}><meshPhysicalMaterial color="#DC2626" {...ABS_MAT} /></RoundedBox>))}
              <RoundedBox args={[0.78, 0.18, 0.78]} position={[0, 1.78, 0]} radius={0.03} castShadow><meshPhysicalMaterial color="#DC2626" {...ABS_MAT} /></RoundedBox>
            </group>
          )}

          {prop.type === 'windmill' && (
            <group>
              <mesh position={[0, 1.15, 0]} castShadow receiveShadow><cylinderGeometry args={[0.42, 0.68, 2.30, 8]} /><meshPhysicalMaterial color="#F4F6F8" {...ABS_MAT} /></mesh>
              <mesh position={[0, 2.55, 0]} castShadow><coneGeometry args={[0.56, 0.72, 8]} /><meshPhysicalMaterial color="#D01012" {...ABS_MAT} /></mesh>
              <RoundedBox args={[0.36, 0.68, 0.10]} position={[0, 0.34, 0.62]} radius={0.02}><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox>
              <group ref={windmillBladeRef} position={[0, 2.02, 0.52]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.10, 0.10, 0.18, 10]} /><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></mesh>
                {[0, 1, 2, 3].map((bi) => (
                  <group key={bi} rotation={[0, 0, (bi * Math.PI) / 2]}>
                    <RoundedBox args={[0.08, 1.35, 0.05]} position={[0, 0.68, 0]} radius={0.01} castShadow><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></RoundedBox>
                    <RoundedBox args={[0.32, 1.02, 0.03]} position={[0.18, 0.76, 0.02]} radius={0.01} castShadow><meshPhysicalMaterial color="#FEF3C7" {...ABS_MAT} /></RoundedBox>
                  </group>
                ))}
              </group>
            </group>
          )}

          {prop.type === 'playground' && (
            <group>
              <RoundedBox args={[0.88, 0.12, 0.88]} position={[0, 0.92, -0.25]} radius={0.02} castShadow><meshPhysicalMaterial color="#F2CD37" {...ABS_MAT} /></RoundedBox>
              {[[-0.38, -0.64], [0.38, -0.64], [-0.38, 0.14], [0.38, 0.14]].map(([px, pz], i) => (
                <mesh key={i} position={[px, 0.56, pz]} castShadow><cylinderGeometry args={[0.045, 0.045, 1.12, 8]} /><meshPhysicalMaterial color="#0055BF" {...ABS_MAT} /></mesh>
              ))}
              <RoundedBox args={[0.56, 0.08, 1.15]} position={[0, 0.48, 0.48]} rotation={[0.68, 0, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#D01012" {...ABS_MAT} /></RoundedBox>
              <mesh position={[0, 1.48, -0.25]} castShadow><coneGeometry args={[0.68, 0.54, 4]} /><meshPhysicalMaterial color="#237841" {...ABS_MAT} /></mesh>
            </group>
          )}

          {prop.type === 'well' && (
            <group>
              {[0, 1].map((tier) =>
                Array.from({ length: 8 }).map((_, i) => {
                  const ang = (i / 8) * Math.PI * 2 + tier * (Math.PI / 8);
                  const col = (i + tier) % 3 === 0 ? '#94A3B8' : (i + tier) % 3 === 1 ? '#A0A5A9' : '#64748B';
                  return <RoundedBox key={`ws_${tier}_${i}`} args={[0.34, 0.26, 0.18]} position={[Math.cos(ang) * 0.42, 0.13 + tier * 0.25, Math.sin(ang) * 0.42]} rotation={[0, -ang + Math.PI / 2, 0]} radius={0.025} castShadow receiveShadow><meshPhysicalMaterial color={col} {...ABS_MAT} /></RoundedBox>;
                })
              )}
              <mesh position={[0, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.44, 0.08, 8, 16]} /><meshPhysicalMaterial color="#CBD5E1" {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.37, 16]} /><meshPhysicalMaterial color="#38BDF8" roughness={0.06} clearcoat={1} transparent opacity={0.86} /></mesh>
              {[-0.44, 0.44].map((px, i) => (<RoundedBox key={i} args={[0.11, 1.05, 0.11]} position={[px, 0.96, 0]} radius={0.015} castShadow><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox>))}
              <mesh position={[0, 1.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.045, 0.045, 0.96, 10]} /><meshPhysicalMaterial color="#9A592A" {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.72, 0]} castShadow><cylinderGeometry args={[0.13, 0.10, 0.20, 10]} /><meshPhysicalMaterial color="#8B5A2B" {...ABS_MAT} /></mesh>
              <group position={[0, 1.50, 0]}>
                {[0, 1, 2].map((r) => (
                  <React.Fragment key={`rf_${r}`}>
                    <RoundedBox args={[1.18, 0.09, 0.22]} position={[0, r * 0.14, 0.38 - r * 0.15]} rotation={[0.58, 0, 0]} radius={0.015} castShadow><meshPhysicalMaterial color={r % 2 === 0 ? '#B91C1C' : '#DC2626'} {...ABS_MAT} /></RoundedBox>
                    <RoundedBox args={[1.18, 0.09, 0.22]} position={[0, r * 0.14, -(0.38 - r * 0.15)]} rotation={[-0.58, 0, 0]} radius={0.015} castShadow><meshPhysicalMaterial color={r % 2 === 0 ? '#B91C1C' : '#DC2626'} {...ABS_MAT} /></RoundedBox>
                  </React.Fragment>
                ))}
                <RoundedBox args={[1.22, 0.11, 0.14]} position={[0, 0.36, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#7F1D1D" {...ABS_MAT} /></RoundedBox>
              </group>
            </group>
          )}

          {prop.type === 'campfire' && (
            <group>
              {Array.from({ length: 8 }).map((_, i) => {
                const a = (i / 8) * Math.PI * 2;
                return <mesh key={i} position={[Math.cos(a) * 0.42, 0.085, Math.sin(a) * 0.42]} scale={[0.9, 0.72, 0.85]} castShadow receiveShadow><dodecahedronGeometry args={[0.14, 0]} /><meshPhysicalMaterial color={i % 2 === 0 ? '#64748B' : '#94A3B8'} {...ABS_MAT} /></mesh>;
              })}
              <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.34, 14]} /><meshStandardMaterial color="#27272A" emissive="#EA580C" emissiveIntensity={0.85} /></mesh>
              {[0, 1, 2, 3].map((li) => {
                const a = (li / 4) * Math.PI * 2 + 0.4;
                return <mesh key={li} position={[Math.cos(a) * 0.12, 0.12 + (li % 2) * 0.03, Math.sin(a) * 0.12]} rotation={[0.45, a, Math.PI / 2.6]} castShadow><cylinderGeometry args={[0.052, 0.060, 0.54, 8]} /><meshPhysicalMaterial color={li % 2 === 0 ? '#5B321A' : '#7C4728'} {...ABS_MAT} /></mesh>;
              })}
              <group ref={flameMainRef} position={[0, 0.28, 0]}>
                <mesh position={[0, 0.06, 0]}><coneGeometry args={[0.16, 0.44, 7]} /><meshPhysicalMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={1.4} transparent opacity={0.88} roughness={0.1} /></mesh>
                <mesh position={[0, 0.0, 0]}><coneGeometry args={[0.10, 0.30, 7]} /><meshBasicMaterial color="#FEF08A" /></mesh>
              </group>
              <mesh ref={flameLRef} position={[-0.10, 0.26, 0.06]} rotation={[0.15, 0, 0.24]}><coneGeometry args={[0.09, 0.28, 6]} /><meshPhysicalMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.2} transparent opacity={0.82} /></mesh>
              <mesh ref={flameRRef} position={[0.11, 0.25, -0.05]} rotation={[-0.15, 0, -0.22]}><coneGeometry args={[0.085, 0.26, 6]} /><meshPhysicalMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={1.3} transparent opacity={0.84} /></mesh>
              <group ref={sparkRef} position={[0, 0.55, 0]}>
                {[[-0.08, 0, 0.06], [0.09, 0.14, -0.05], [0, 0.24, 0.07]].map(([sx, sy, sz], si) => (<mesh key={si} position={[sx, sy, sz]}><boxGeometry args={[0.032, 0.032, 0.032]} /><meshBasicMaterial color="#FDE047" /></mesh>))}
              </group>
              <pointLight position={[0, 0.72, 0]} intensity={isNight ? 5.2 : 1.5} distance={isNight ? 14 : 6} color="#FB923C" />
            </group>
          )}

          {prop.type === 'fruit_basket' && (
            <group>
              <RoundedBox args={[0.60, 0.30, 0.52]} position={[0, 0.15, 0]} radius={0.025} castShadow><meshPhysicalMaterial color="#B45309" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[0.64, 0.06, 0.56]} position={[0, 0.29, 0]} radius={0.015}><meshPhysicalMaterial color="#D97706" {...ABS_MAT} /></RoundedBox>
              {[[-0.14, 0.08, '#DC2626'], [0.14, 0.06, '#F97316'], [0, -0.10, '#22C55E'], [0.02, 0.12, '#EAB308']].map(([ox, oz, col], i) => (
                <mesh key={i} position={[ox, 0.35 + (i === 3 ? 0.04 : 0), oz]} castShadow><sphereGeometry args={[0.105, 10, 10]} /><meshPhysicalMaterial color={col} roughness={0.14} clearcoat={0.95} /></mesh>
              ))}
            </group>
          )}

          {prop.type === 'cart' && (
            <group>
              {/* 수레 본체 + 전면 손잡이 2개 */}
              <RoundedBox args={[0.80, 0.09, 1.06]} position={[0, 0.34, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></RoundedBox>
              {[-0.37, 0.37].map((sx, i) => (<RoundedBox key={i} args={[0.07, 0.26, 1.06]} position={[sx, 0.48, 0]} radius={0.015} castShadow><meshPhysicalMaterial color="#9A592A" {...ABS_MAT} /></RoundedBox>))}
              <RoundedBox args={[0.80, 0.26, 0.07]} position={[0, 0.48, -0.50]} radius={0.015} castShadow><meshPhysicalMaterial color="#9A592A" {...ABS_MAT} /></RoundedBox>
              {[-0.28, 0.28].map((hx, i) => (<mesh key={i} position={[hx, 0.34, 0.74]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.028, 0.028, 0.48, 8]} /><meshPhysicalMaterial color="#5B321A" {...ABS_MAT} /></mesh>))}
              {/* 바퀴 차축 */}
              <mesh position={[0, 0.23, -0.04]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.032, 0.032, 1.04, 10]} /><meshPhysicalMaterial color="#334155" metalness={0.5} roughness={0.3} /></mesh>
              {/* 정방향 좌·우 수레 바퀴 (Y축 90도 회전 + 허브 + 십자 바퀴살) */}
              {[-0.47, 0.47].map((wx, i) => (
                <group key={i} position={[wx, 0.23, -0.04]} rotation={[0, Math.PI / 2, 0]}>
                  <mesh castShadow><torusGeometry args={[0.21, 0.042, 10, 18]} /><meshPhysicalMaterial color="#18181B" roughness={0.28} /></mesh>
                  <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.06, 0.06, 0.06, 10]} /><meshPhysicalMaterial color="#D97706" {...ABS_MAT} /></mesh>
                  <mesh><boxGeometry args={[0.38, 0.035, 0.025]} /><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></mesh>
                  <mesh><boxGeometry args={[0.035, 0.38, 0.025]} /><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></mesh>
                </group>
              ))}
            </group>
          )}

          {prop.type === 'hay_bale' && (
            <group position={[0, 0.30, 0]} rotation={[0, 0, Math.PI / 2]}>
              <mesh castShadow><cylinderGeometry args={[0.30, 0.30, 0.78, 16]} /><meshPhysicalMaterial color="#EAB308" {...ABS_MAT} /></mesh>
              {[-0.22, 0.22].map((ty, i) => (<mesh key={i} position={[0, ty, 0]}><cylinderGeometry args={[0.308, 0.308, 0.04, 16]} /><meshPhysicalMaterial color="#92400E" {...ABS_MAT} /></mesh>))}
            </group>
          )}
          {prop.type === 'bucket' && (<mesh position={[0, 0.18, 0]} castShadow><cylinderGeometry args={[0.18, 0.14, 0.34, 12]} /><meshPhysicalMaterial color="#0055BF" {...ABS_MAT} /></mesh>)}
          {isFence && (
            <group>
              <RoundedBox args={[0.22, 0.82, 0.22]} position={[0, 0.41, 0]} radius={0.02}><meshPhysicalMaterial color={prop.type === 'fence_stone' ? '#6C7278' : '#6F3E21'} {...ABS_MAT} /></RoundedBox>
              {hasAnyConn ? (<>{conn.e && renderFenceRail(1, 0, prop.type === 'fence_stone', prop.type === 'fence_log')}{conn.w && renderFenceRail(-1, 0, prop.type === 'fence_stone', prop.type === 'fence_log')}{conn.s && renderFenceRail(0, 1, prop.type === 'fence_stone', prop.type === 'fence_log')}{conn.n && renderFenceRail(0, -1, prop.type === 'fence_stone', prop.type === 'fence_log')}</>)
                : (<>{renderFenceRail(1, 0, prop.type === 'fence_stone', prop.type === 'fence_log')}{renderFenceRail(-1, 0, prop.type === 'fence_stone', prop.type === 'fence_log')}</>)}
            </group>
          )}
          {prop.type === 'door' && (
            <group position={[0, 0, -0.45]} rotation={[0, prop.open ? 1.4 : 0, 0]}>
              <RoundedBox args={[0.14, 1.94, 0.90]} position={[0, 0.97, 0.45]} radius={0.02} castShadow><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox>
              <mesh position={[0.09, 0.92, 0.74]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.055, 0.055, 0.06, 10]} /><meshPhysicalMaterial color="#F2CD37" {...ABS_MAT} /></mesh>
            </group>
          )}
          {prop.type === 'cross' && (<group><RoundedBox args={[0.18, 1.75, 0.16]} position={[0, 0.875, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#F2CD37" metalness={0.5} roughness={0.14} clearcoat={0.9} /></RoundedBox><RoundedBox args={[0.96, 0.18, 0.16]} position={[0, 1.24, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#F2CD37" metalness={0.5} roughness={0.14} clearcoat={0.9} /></RoundedBox></group>)}
          {prop.type === 'pulpit' && (<group><RoundedBox args={[0.70, 0.82, 0.42]} position={[0, 0.48, 0]} radius={0.02}><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></RoundedBox><RoundedBox args={[0.92, 0.08, 0.58]} position={[0, 0.92, 0]} rotation={[0.12, 0, 0]} radius={0.015}><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox></group>)}
          {prop.type === 'offering' && (<RoundedBox args={[0.48, 0.88, 0.44]} position={[0, 0.44, 0]} radius={0.02}><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></RoundedBox>)}
          {prop.type === 'pew' && (<group><RoundedBox args={[1.85, 0.10, 0.48]} position={[0, 0.36, 0]} radius={0.02}><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></RoundedBox><RoundedBox args={[1.80, 0.05, 0.40]} position={[0, 0.43, 0]} radius={0.015}><meshPhysicalMaterial color="#C91A09" {...ABS_MAT} /></RoundedBox><RoundedBox args={[1.85, 0.46, 0.09]} position={[0, 0.64, -0.22]} radius={0.02}><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></RoundedBox></group>)}
          {prop.type === 'speaker' && (<RoundedBox args={[0.48, 0.84, 0.42]} position={[0, 0.42, 0]} radius={0.02}><meshPhysicalMaterial color="#18181B" {...ABS_MAT} /></RoundedBox>)}
          {prop.type === 'torch' && (<group><mesh position={[0, 0.56, 0]}><cylinderGeometry args={[0.06, 0.075, 1.12, 8]} /><meshPhysicalMaterial color="#18181B" {...ABS_MAT} /></mesh><RoundedBox args={[0.28, 0.32, 0.28]} position={[0, 1.18, 0]} radius={0.02}><meshStandardMaterial color="#FFE047" emissive="#F59E0B" emissiveIntensity={isNight ? 2.2 : 0.9} /></RoundedBox><pointLight position={[0, 1.32, 0]} intensity={isNight ? 3.8 : 0.8} distance={isNight ? 11 : 4.5} color="#FFE047" /></group>)}
          {prop.type === 'flower' && (
            <group>
              {/* 원형 테라코타 화분 + 흙 + 곡선 줄기 + 다층 꽃잎 3송이 */}
              <mesh position={[0, 0.16, 0]} castShadow><cylinderGeometry args={[0.24, 0.17, 0.32, 14]} /><meshPhysicalMaterial color="#C2410C" {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.31, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.24, 0.032, 8, 16]} /><meshPhysicalMaterial color="#EA580C" {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.30, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.21, 14]} /><meshStandardMaterial color="#5B321A" roughness={0.8} /></mesh>
              {[
                { fx: 0, fz: 0, h: 0.36, col: '#F43F5E' },
                { fx: -0.11, fz: 0.08, h: 0.28, col: '#FACC15' },
                { fx: 0.11, fz: -0.06, h: 0.30, col: '#A855F7' }
              ].map((fl, fi) => (
                <group key={fi} position={[fl.fx, 0.30, fl.fz]}>
                  <mesh position={[0, fl.h / 2, 0]}><cylinderGeometry args={[0.018, 0.022, fl.h, 8]} /><meshPhysicalMaterial color="#16A34A" {...ABS_MAT} /></mesh>
                  <mesh position={[0.05, fl.h * 0.45, 0]} rotation={[0, 0, -0.6]} scale={[1.3, 0.35, 0.6]}><sphereGeometry args={[0.06, 8, 6]} /><meshPhysicalMaterial color="#22C55E" {...ABS_MAT} /></mesh>
                  <group position={[0, fl.h, 0]}>
                    {[0, 1, 2, 3, 4].map((pi) => {
                      const a = (pi / 5) * Math.PI * 2;
                      return <mesh key={pi} position={[Math.cos(a) * 0.055, 0, Math.sin(a) * 0.055]}><sphereGeometry args={[0.048, 8, 8]} /><meshPhysicalMaterial color={fl.col} {...ABS_MAT} /></mesh>;
                    })}
                    <mesh position={[0, 0.02, 0]}><sphereGeometry args={[0.042, 8, 8]} /><meshPhysicalMaterial color="#FEF08A" {...ABS_MAT} /></mesh>
                  </group>
                </group>
              ))}
            </group>
          )}
          {prop.type === 'table' && (
            <group>
              <mesh position={[0, 0.70, 0]} castShadow><cylinderGeometry args={[0.52, 0.52, 0.08, 18]} /><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.35, 0]} castShadow><cylinderGeometry args={[0.09, 0.14, 0.68, 12]} /><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></mesh>
              <mesh position={[0, 0.04, 0]}><cylinderGeometry args={[0.32, 0.34, 0.08, 16]} /><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></mesh>
            </group>
          )}
          {prop.type === 'chair' && (
            <group>
              <RoundedBox args={[0.48, 0.08, 0.48]} position={[0, 0.38, 0.02]} radius={0.035} castShadow><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[0.42, 0.045, 0.40]} position={[0, 0.43, 0.03]} radius={0.022}><meshPhysicalMaterial color="#991B1B" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[0.48, 0.42, 0.075]} position={[0, 0.62, -0.20]} rotation={[-0.12, 0, 0]} radius={0.035} castShadow><meshPhysicalMaterial color="#8B4A21" {...ABS_MAT} /></RoundedBox>
              <mesh position={[0, 0.83, -0.23]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.038, 0.038, 0.48, 12]} /><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></mesh>
              {[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([lx, lz], i) => (<mesh key={i} position={[lx, 0.19, lz]} castShadow><cylinderGeometry args={[0.032, 0.028, 0.38, 10]} /><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></mesh>))}
            </group>
          )}
          {prop.type === 'bed' && (
            <group>
              <RoundedBox args={[0.96, 0.24, 1.62]} position={[0, 0.16, 0]} radius={0.03} castShadow><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[0.98, 0.62, 0.10]} position={[0, 0.34, -0.76]} radius={0.03} castShadow><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[0.88, 0.16, 1.48]} position={[0, 0.32, 0.02]} radius={0.04}><meshPhysicalMaterial color="#FFFFFF" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[0.90, 0.14, 0.96]} position={[0, 0.36, 0.28]} radius={0.04}><meshPhysicalMaterial color="#DC2626" {...ABS_MAT} /></RoundedBox>
              <RoundedBox args={[0.56, 0.12, 0.30]} position={[0, 0.43, -0.50]} radius={0.05}><meshPhysicalMaterial color="#FEF3C7" {...ABS_MAT} /></RoundedBox>
            </group>
          )}
          {prop.type === 'window' && (<RoundedBox args={[0.92, 0.96, 0.14]} position={[0, 0.48, 0]} radius={0.02}><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox>)}
          {prop.type === 'mirror' && (<RoundedBox args={[0.64, 1.48, 0.08]} position={[0, 0.74, 0]} radius={0.02}><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></RoundedBox>)}
        </>
      )}
    </group>
  );
}

// =====================================================================
// 9. 직업·동물 코스튬 레고 모자/헬멧 액세서리
// =====================================================================
function LegoNpcHatAccessory({ hatType }) {
  if (!hatType) return null;
  return (
    <group position={[0, 1.03, 0]}>
      {hatType === 'police' && (
        <group>
          <mesh castShadow><cylinderGeometry args={[0.19, 0.17, 0.11, 14]} /><meshPhysicalMaterial color="#1E3A8A" {...ABS_MAT} /></mesh>
          <RoundedBox args={[0.28, 0.03, 0.14]} position={[0, -0.04, 0.12]} radius={0.01}><meshPhysicalMaterial color="#0F172A" {...ABS_MAT} /></RoundedBox>
          <mesh position={[0, 0.01, 0.18]}><sphereGeometry args={[0.035, 8, 8]} /><meshPhysicalMaterial color="#F2CD37" metalness={0.6} roughness={0.15} /></mesh>
        </group>
      )}
      {hatType === 'fire' && (
        <group>
          <mesh castShadow><sphereGeometry args={[0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><meshPhysicalMaterial color="#DC2626" {...ABS_MAT} /></mesh>
          <mesh position={[0, -0.01, 0]}><cylinderGeometry args={[0.23, 0.24, 0.04, 14]} /><meshPhysicalMaterial color="#B91C1C" {...ABS_MAT} /></mesh>
          <RoundedBox args={[0.10, 0.10, 0.05]} position={[0, 0.06, 0.18]} radius={0.01}><meshPhysicalMaterial color="#F2CD37" {...ABS_MAT} /></RoundedBox>
        </group>
      )}
      {hatType === 'chef' && (
        <group>
          <mesh position={[0, 0.02, 0]} castShadow><cylinderGeometry args={[0.17, 0.17, 0.12, 14]} /><meshPhysicalMaterial color="#FFFFFF" {...ABS_MAT} /></mesh>
          <mesh position={[0, 0.14, 0]} scale={[1.15, 0.85, 1.15]} castShadow><sphereGeometry args={[0.18, 14, 12]} /><meshPhysicalMaterial color="#FFFFFF" {...ABS_MAT} /></mesh>
        </group>
      )}
      {hatType === 'astro' && (
        <group position={[0, -0.14, 0]}>
          <mesh castShadow><sphereGeometry args={[0.23, 16, 14]} /><meshPhysicalMaterial color="#F8FAFC" {...ABS_MAT} /></mesh>
          <mesh position={[0, 0.02, 0.14]}><sphereGeometry args={[0.16, 14, 12]} /><meshPhysicalMaterial color="#F59E0B" metalness={0.75} roughness={0.1} clearcoat={1} /></mesh>
        </group>
      )}
      {hatType === 'explorer' && (
        <group>
          <mesh position={[0, 0.04, 0]} castShadow><cylinderGeometry args={[0.15, 0.18, 0.14, 12]} /><meshPhysicalMaterial color="#9A592A" {...ABS_MAT} /></mesh>
          <mesh position={[0, -0.02, 0]} castShadow><cylinderGeometry args={[0.28, 0.28, 0.035, 16]} /><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></mesh>
        </group>
      )}
      {hatType === 'costume_shark' && (
        <group>
          <mesh position={[0, 0.02, 0]} castShadow><sphereGeometry args={[0.21, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6]} /><meshPhysicalMaterial color="#38BDF8" {...ABS_MAT} /></mesh>
          <mesh position={[0, 0.22, -0.04]} rotation={[-0.3, 0, 0]} castShadow><coneGeometry args={[0.08, 0.24, 4]} /><meshPhysicalMaterial color="#0284C7" {...ABS_MAT} /></mesh>
        </group>
      )}
      {hatType === 'costume_bunny' && (
        <group>
          <mesh position={[0, 0.0, 0]} castShadow><sphereGeometry args={[0.20, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><meshPhysicalMaterial color="#FFFFFF" {...ABS_MAT} /></mesh>
          {[-0.09, 0.09].map((ex, i) => (
            <RoundedBox key={i} args={[0.075, 0.28, 0.06]} position={[ex, 0.22, 0]} rotation={[0, 0, i === 0 ? 0.15 : -0.15]} radius={0.02} castShadow>
              <meshPhysicalMaterial color="#FFFFFF" {...ABS_MAT} />
            </RoundedBox>
          ))}
        </group>
      )}
      {hatType === 'costume_bear' && (
        <group>
          <mesh position={[0, 0.0, 0]} castShadow><sphereGeometry args={[0.20, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><meshPhysicalMaterial color="#F472B6" {...ABS_MAT} /></mesh>
          <mesh position={[-0.14, 0.16, 0]} castShadow><sphereGeometry args={[0.075, 10, 10]} /><meshPhysicalMaterial color="#38BDF8" {...ABS_MAT} /></mesh>
          <mesh position={[0.14, 0.16, 0]} castShadow><sphereGeometry args={[0.075, 10, 10]} /><meshPhysicalMaterial color="#FACC15" {...ABS_MAT} /></mesh>
        </group>
      )}
      {hatType === 'costume_lion' && (
        <group position={[0, -0.12, -0.02]}>
          <mesh castShadow><torusGeometry args={[0.20, 0.075, 10, 16]} /><meshPhysicalMaterial color="#9A3412" {...ABS_MAT} /></mesh>
          {[-0.14, 0.14].map((ex, i) => (<mesh key={i} position={[ex, 0.20, 0]}><sphereGeometry args={[0.06, 8, 8]} /><meshPhysicalMaterial color="#F59E0B" {...ABS_MAT} /></mesh>))}
        </group>
      )}
    </group>
  );
}

// =====================================================================
// 10. 아치형 다리 · 물레방아 · 구름 · 복셀 메시 · NPC · 플레이어 물리 리그
// =====================================================================

// =====================================================================
// ★ LEGO CITY 마스터 랜드마크 (회전 대관람차 · 다층 모듈러 타워 · 주행 차량 · 시티 사인)
// =====================================================================
function LegoCityMasterLandmarks({ isNight }) {
  const ferrisRef = useRef();
  const car1Ref = useRef();
  const car2Ref = useRef();

  useFrame(({ clock }, delta) => {
    if (ferrisRef.current) ferrisRef.current.rotation.z += delta * 0.35;
    const t = clock.elapsedTime;
    // 도로 위를 달리는 레고 스포츠카 & 택시
    if (car1Ref.current) {
      const zPos = ((t * 2.8 + 16) % 32) - 16;
      car1Ref.current.position.set(1.15, 0.56, zPos);
    }
    if (car2Ref.current) {
      const xPos = 16 - ((t * 2.4 + 16) % 32);
      car2Ref.current.position.set(xPos, 0.56, -1.15);
    }
  });

  const gondolaColors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6', '#06B6D4', '#EAB308'];

  return (
    <group>
      {/* 1. 회전하는 레고 시티 대관람차 (Ferris Wheel — 북측 광장 랜드마크) */}
      <group position={[-11.5, 0.5, -13.5]} rotation={[0, 0.35, 0]}>
        {/* A-프레임 지지대 */}
        {[-0.65, 0.65].map((dz, di) => (
          <group key={di} position={[0, 0, dz]}>
            <RoundedBox args={[0.24, 5.4, 0.24]} position={[-1.3, 2.5, 0]} rotation={[0, 0, -0.24]} radius={0.02} castShadow><meshPhysicalMaterial color="#E2E8F0" {...ABS_MAT} /></RoundedBox>
            <RoundedBox args={[0.24, 5.4, 0.24]} position={[1.3, 2.5, 0]} rotation={[0, 0, 0.24]} radius={0.02} castShadow><meshPhysicalMaterial color="#E2E8F0" {...ABS_MAT} /></RoundedBox>
          </group>
        ))}
        {/* 승강 플랫폼 */}
        <RoundedBox args={[3.8, 0.36, 2.2]} position={[0, 0.18, 0]} radius={0.03} castShadow><meshPhysicalMaterial color="#334155" {...ABS_MAT} /></RoundedBox>

        {/* 회전 휠 & 8개 컬러 곤돌라 */}
        <group ref={ferrisRef} position={[0, 5.1, 0]}>
          <mesh castShadow><torusGeometry args={[3.4, 0.12, 10, 24]} /><meshPhysicalMaterial color="#FACC15" {...ABS_MAT} /></mesh>
          <mesh castShadow><torusGeometry args={[2.1, 0.08, 8, 20]} /><meshPhysicalMaterial color="#38BDF8" {...ABS_MAT} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.45, 0.45, 1.55, 14]} /><meshPhysicalMaterial color="#DC2626" {...ABS_MAT} /></mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const ang = (i / 8) * Math.PI * 2;
            const gx = Math.cos(ang) * 3.4;
            const gy = Math.sin(ang) * 3.4;
            return (
              <React.Fragment key={i}>
                <RoundedBox args={[6.8, 0.08, 0.08]} rotation={[0, 0, ang]} radius={0.01}><meshPhysicalMaterial color="#F8FAFC" {...ABS_MAT} /></RoundedBox>
                <group position={[gx, gy, 0]}>
                  <RoundedBox args={[0.78, 0.72, 0.86]} radius={0.06} castShadow>
                    <meshPhysicalMaterial color={gondolaColors[i]} {...ABS_MAT} />
                  </RoundedBox>
                  <RoundedBox args={[0.62, 0.28, 0.90]} position={[0, 0.08, 0]} radius={0.02}>
                    <meshStandardMaterial color="#BAE6FD" emissive="#38BDF8" emissiveIntensity={isNight ? 1.4 : 0.3} />
                  </RoundedBox>
                </group>
              </React.Fragment>
            );
          })}
        </group>
      </group>

      {/* 2. 다층 유럽풍 레고 모듈러 시계탑 빌딩 (북동 코너) */}
      <group position={[12.5, 0.5, -13.0]}>
        {/* 1~3층 본체 (베이지 + 화이트 몰딩 + 아치형 창문) */}
        <RoundedBox args={[4.4, 5.4, 3.6]} position={[0, 2.7, 0]} radius={0.04} castShadow receiveShadow>
          <meshPhysicalMaterial color="#F3E5AB" {...ABS_MAT} />
        </RoundedBox>
        {/* 층간 화이트 코니스 몰딩 */}
        {[1.8, 3.6, 5.4].map((my, mi) => (
          <RoundedBox key={mi} args={[4.68, 0.18, 3.88]} position={[0, my, 0]} radius={0.02} castShadow>
            <meshPhysicalMaterial color="#F8FAFC" {...ABS_MAT} />
          </RoundedBox>
        ))}
        {/* 1층 스트라이프 카페 어닝 */}
        {[-1.4, -0.7, 0, 0.7, 1.4].map((ax, ai) => (
          <RoundedBox key={ai} args={[0.68, 0.10, 0.85]} position={[ax, 1.55, 2.05]} rotation={[0.35, 0, 0]} radius={0.015} castShadow>
            <meshPhysicalMaterial color={ai % 2 === 0 ? '#DC2626' : '#FFFFFF'} {...ABS_MAT} />
          </RoundedBox>
        ))}
        {/* 2·3층 발광 창문 그리드 */}
        {[2.65, 4.45].map((wy, wi) =>
          [-1.35, -0.45, 0.45, 1.35].map((wx, xi) => (
            <group key={`${wi}_${xi}`} position={[wx, wy, 1.82]}>
              <RoundedBox args={[0.64, 0.96, 0.08]} radius={0.02}><meshPhysicalMaterial color="#334155" {...ABS_MAT} /></RoundedBox>
              <mesh position={[0, 0, 0.045]}><planeGeometry args={[0.50, 0.80]} /><meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={isNight ? 1.8 : 0.35} /></mesh>
            </group>
          ))
        )}
        {/* 중앙 시계탑 & 뾰족 지붕 */}
        <RoundedBox args={[1.8, 2.2, 1.8]} position={[0, 6.5, 0]} radius={0.03} castShadow><meshPhysicalMaterial color="#E5D392" {...ABS_MAT} /></RoundedBox>
        <mesh position={[0, 6.6, 0.93]}><circleGeometry args={[0.56, 18]} /><meshStandardMaterial color="#FFFFFF" emissive="#FEF3C7" emissiveIntensity={isNight ? 1.2 : 0.2} /></mesh>
        <mesh position={[0, 8.35, 0]} castShadow><coneGeometry args={[1.38, 1.65, 4]} /><meshPhysicalMaterial color="#1E3A8A" {...ABS_MAT} /></mesh>
      </group>

      {/* 3. 컬렉터급 레고 주행 차량 (스피드 슈퍼카 + 산타 익스프레스 트럭!) */}
      <group ref={car1Ref} position={[1.15, 0.50, 0]}>
        <LegoSpeedSupercar primaryColor="#C91A09" accentColor="#18181B" stripeColor="#F2CD37" isMoving={true} speed={3.2} scale={0.76} />
      </group>

      <group ref={car2Ref} position={[0, 0.50, -1.15]} rotation={[0, -Math.PI / 2, 0]}>
        <LegoChristmasExpressTruck isMoving={true} speed={2.8} scale={0.72} />
      </group>

      {/* 4. 7F 레고 시티 중앙 크리스마스 원더랜드 광장 */}
      <LegoGiantChristmasTree position={[5.6, 0.50, -5.6]} scale={1.15} showGifts={true} />
      <LegoSantaSleighAndReindeer position={[-6.2, 0.50, 5.2]} rotationY={0.75} scale={0.92} />
      <LegoSnowman position={[3.2, 0.50, -3.6]} rotationY={-0.6} scale={0.92} />
      <LegoSnowman position={[7.8, 0.50, -3.6]} rotationY={-2.2} scale={0.85} />
      <LegoCandyCane position={[3.6, 0.50, -7.2]} rotationY={0.3} scale={1.15} />
      <LegoCandyCane position={[7.6, 0.50, -7.2]} rotationY={Math.PI - 0.3} scale={1.15} />
      <LegoChristmasFireplace position={[12.5, 0.50, -10.8]} rotationY={0} scale={0.92} />
      <LegoChristmasWreath position={[12.5, 4.45, -11.12]} scale={1.15} />
      <LegoGarlandString start={[10.3, 2.0, -11.05]} end={[14.7, 2.0, -11.05]} sag={0.28} bulbs={11} />
    </group>
  );
}

function AmbientWorldDetails({ biome, isNight }) {
  const cloudsRef = useRef(), wheelRef = useRef();
  const stars = useMemo(() => Array.from({ length: 80 }).map((_, i) => {
    const a = (i * 137.5) % 360, r = 42 + (i % 15) * 2;
    return [Math.cos(a) * r, 18 + (i % 18), Math.sin(a) * r];
  }), []);

  useFrame(({ clock }, delta) => {
    if (cloudsRef.current) cloudsRef.current.position.x = Math.sin(clock.elapsedTime * 0.06) * 4.5;
    if (wheelRef.current) wheelRef.current.rotation.x += delta * 0.9;
  });

  const br = MEADOW_BRIDGE_SPEC;
  const plankCount = 15;
  const railPosts = [-3.1, -1.55, 0, 1.55, 3.1];

  return (
    <group>
      {isNight && (
        <group>
          <mesh position={[-18, 22, -26]}><sphereGeometry args={[2.8, 16, 16]} /><meshBasicMaterial color="#FEF3C7" /></mesh>
          <pointLight position={[-16, 20, -24]} intensity={1.1} distance={80} color="#CBD5E1" />
          {stars.map(([sx, sy, sz], i) => (<mesh key={i} position={[sx, sy, sz]}><boxGeometry args={[0.18, 0.18, 0.18]} /><meshBasicMaterial color="#FFFFFF" /></mesh>))}
        </group>
      )}
      <group ref={cloudsRef}>
        {[[-10, 15, -8, 1.15], [8, 16.5, -12, 1.35], [14, 15.5, 6, 1.05]].map(([cx, cy, cz, s], i) => (
          <group key={i} position={[cx, cy, cz]} scale={[s, s, s]}>
            <RoundedBox args={[2.2, 0.7, 1.4]} radius={0.06}><meshPhysicalMaterial color={isNight ? '#334155' : '#FFFFFF'} roughness={0.18} clearcoat={0.7} /></RoundedBox>
            <RoundedBox args={[1.4, 0.6, 1.1]} position={[0.4, 0.5, 0]} radius={0.06}><meshPhysicalMaterial color={isNight ? '#334155' : '#FFFFFF'} roughness={0.18} clearcoat={0.7} /></RoundedBox>
          </group>
        ))}
      </group>

      <LegoFallingSnow count={220} area={36} height={15} center={[0, 0, 0]} />
      {biome === 'city' && <LegoCityMasterLandmarks isNight={isNight} />}
      {biome !== 'city' && (
        <group>
          <LegoGiantChristmasTree position={[5.2, 0.5, -5.2]} scale={0.95} showGifts={true} />
          <LegoSnowman position={[3.2, 0.5, -3.8]} rotationY={-0.5} scale={0.88} />
          <LegoSantaSleighAndReindeer position={[-5.8, 0.5, -5.2]} rotationY={0.65} scale={0.85} />
        </group>
      )}
      {biome === 'meadow' && (
        <group>
          <group position={[0, 0, br.centerZ]}>
            {[-3.3, 3.3].map((ax, i) => (<RoundedBox key={i} args={[0.42, 0.42, 2.32]} position={[ax, 0.36, 0]} radius={0.03} castShadow receiveShadow><meshPhysicalMaterial color="#94A3B8" {...ABS_MAT} /></RoundedBox>))}
            {Array.from({ length: plankCount }).map((_, i) => {
              const px = -3.15 + (i / (plankCount - 1)) * 6.30;
              const py = getBridgeSurfaceY(px, br.centerZ, 'meadow') ?? br.baseY;
              return <RoundedBox key={i} args={[0.42, 0.14, 2.16]} position={[px, py - 0.07, 0]} radius={0.02} castShadow receiveShadow><meshPhysicalMaterial color={i % 2 === 0 ? '#9A592A' : '#7C4728'} {...ABS_MAT} /></RoundedBox>;
            })}
            {[-1.04, 1.04].map((rz, ri) => (
              <group key={ri} position={[0, 0, rz]}>
                {railPosts.map((rx, pi) => {
                  const py = getBridgeSurfaceY(rx, br.centerZ, 'meadow') ?? br.baseY;
                  const isEnd = pi === 0 || pi === railPosts.length - 1;
                  return (
                    <group key={pi} position={[rx, py, 0]}>
                      <RoundedBox args={[0.14, isEnd ? 0.84 : 0.68, 0.14]} position={[0, isEnd ? 0.38 : 0.30, 0]} radius={0.02} castShadow><meshPhysicalMaterial color="#5B321A" {...ABS_MAT} /></RoundedBox>
                      {isEnd && <RoundedBox args={[0.18, 0.18, 0.18]} position={[0, 0.88, 0]} radius={0.02}><meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={isNight ? 2.0 : 0.7} /></RoundedBox>}
                    </group>
                  );
                })}
                {[0, 1, 2, 3].map((si) => {
                  const x1 = railPosts[si], x2 = railPosts[si + 1];
                  const y1 = (getBridgeSurfaceY(x1, br.centerZ, 'meadow') ?? br.baseY) + 0.56;
                  const y2 = (getBridgeSurfaceY(x2, br.centerZ, 'meadow') ?? br.baseY) + 0.56;
                  return <RoundedBox key={si} args={[Math.hypot(x2 - x1, y2 - y1) + 0.08, 0.09, 0.10]} position={[(x1 + x2) / 2, (y1 + y2) / 2, 0]} rotation={[0, 0, Math.atan2(y2 - y1, x2 - x1)]} radius={0.015} castShadow><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></RoundedBox>;
                })}
              </group>
            ))}
          </group>

          <group position={[-2.2, 1.35, -3.5]}>
            <RoundedBox args={[0.28, 1.65, 0.28]} position={[-0.4, -0.4, 0]} radius={0.02}><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox>
            <group ref={wheelRef}>
              <mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[1.15, 0.11, 6, 14]} /><meshPhysicalMaterial color="#7C4728" {...ABS_MAT} /></mesh>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <group key={i} rotation={[(i / 8) * Math.PI * 2, 0, 0]}>
                  <RoundedBox args={[0.12, 2.25, 0.12]} radius={0.015}><meshPhysicalMaterial color="#6F3E21" {...ABS_MAT} /></RoundedBox>
                  <RoundedBox args={[0.40, 0.18, 0.26]} position={[0, 1.18, 0]} radius={0.015}><meshPhysicalMaterial color="#C67B42" {...ABS_MAT} /></RoundedBox>
                </group>
              ))}
            </group>
          </group>
        </group>
      )}
    </group>
  );
}

function VoxelWorldMesh({
  blockMap, mode, layerOffset = 0, isInsideChapel, selectedProp, selectedGlbItem, selectedCrop, selectedAnimal, selectedNpcType, propRot,
  onHoverBuildPos, onAddLegoPiece, onPlaceBlueprint, onMineBlock, onAddProp, onAddGlbProp, onPlantCrop, onWaterSoil, onAddAnimal, onAddNpc, onWalkTo
}) {
  const textures = useMemo(() => createBlockTextures(), []);
  const geometries = useMemo(() => buildCulledGeometries(blockMap), [blockMap]);
  const waterMeshRef = useRef();

  useEffect(() => () => { Object.values(textures).forEach((t) => t?.dispose?.()); }, [textures]);
  useEffect(() => () => { Object.values(geometries).forEach((g) => g.dispose()); }, [geometries]);
  useFrame(({ clock }) => { if (waterMeshRef.current) waterMeshRef.current.position.y = Math.sin(clock.elapsedTime * 2.2) * 0.025; });

  const computeHitCoords = (e) => {
    const n = e.face?.normal;
    if (!n) return null;
    const inX = Math.round(e.point.x - n.x * 0.45), inY = Math.round(e.point.y - n.y * 0.45), inZ = Math.round(e.point.z - n.z * 0.45);
    const snapStep = LEGO_SPEC.PITCH / 2;
    return {
      inX, inY, inZ,
      outX: inX + Math.round(n.x), outY: inY + Math.round(n.y), outZ: inZ + Math.round(n.z),
      snapX: Math.round(e.point.x / snapStep) * snapStep,
      surfaceY: Number((inY + 0.5 + layerOffset).toFixed(2)),
      snapZ: Math.round(e.point.z / snapStep) * snapStep
    };
  };

  return (
    <group>
      {Object.entries(geometries).map(([type, geo]) => {
        const meta = BLOCK_MAP_META[type] || BLOCK_CATALOG[0];
        const isRoofFade = isInsideChapel && (type === 'roof_red' || type === 'roof_blue');
        const isWater = type === 'water';
        return (
          <mesh
            key={type}
            ref={isWater ? waterMeshRef : undefined}
            geometry={geo}
            castShadow={!meta.transparent && !isRoofFade}
            receiveShadow
            onPointerMove={(e) => { if (mode !== 'build' && mode !== 'blueprint') return; e.stopPropagation(); const c = computeHitCoords(e); if (c && onHoverBuildPos) onHoverBuildPos([c.snapX, c.surfaceY, c.snapZ]); }}
            onPointerOut={() => { if ((mode === 'build' || mode === 'blueprint') && onHoverBuildPos) onHoverBuildPos(null); }}
            onClick={(e) => {
              e.stopPropagation();
              const c = computeHitCoords(e);
              if (!c) return;
              if (mode === 'walk') onWalkTo(e.point.x, e.point.z);
              else if (mode === 'build') onAddLegoPiece(c.snapX, c.surfaceY, c.snapZ);
              else if (mode === 'blueprint' && onPlaceBlueprint) onPlaceBlueprint(c.snapX, c.surfaceY, c.snapZ);
              else if (mode === 'prop') onAddProp(c.outX, c.outY, c.outZ, selectedProp, propRot);
              else if (mode === 'glb' && selectedGlbItem) onAddGlbProp(c.outX, c.outY, c.outZ, selectedGlbItem, propRot);
              else if (mode === 'farm') onPlantCrop(c.outX, c.outY, c.outZ, selectedCrop);
              else if (mode === 'water') onWaterSoil(c.inX, c.inY, c.inZ);
              else if (mode === 'animal') onAddAnimal(c.outX, c.outZ, selectedAnimal);
              else if (mode === 'npc') onAddNpc(c.outX, c.outY - 0.5, c.outZ, selectedNpcType, propRot);
              else if (mode === 'break') onMineBlock(c.inX, c.inY, c.inZ);
            }}
          >
            <meshPhysicalMaterial
              map={textures[type]}
              color={meta.transparent ? meta.color : '#FFFFFF'}
              roughness={isWater ? 0.06 : (meta.roughness ?? 0.16)}
              metalness={0.02}
              clearcoat={isWater ? 1.0 : 0.82}
              clearcoatRoughness={isWater ? 0.05 : 0.14}
              transparent={Boolean(meta.transparent) || isRoofFade}
              opacity={isRoofFade ? 0.22 : (meta.opacity ?? 1)}
              emissive={meta.emissive || '#000000'}
              emissiveIntensity={meta.emissiveIntensity || 0}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function AutonomousNpcAvatar({ npc, blockMap, legoPieces, propsList, biome, mode, isBandPlaying, onSelectNpc, onRemoveNpc }) {
  const meta = NPC_META_MAP[npc.type] || NPC_CATALOG[0];
  const nameTagTex = useMemo(() => makeNameTagTex(meta.label, '#F59E0B'), [meta.label]);
  useEffect(() => () => nameTagTex.dispose(), [nameTagTex]);
  const npcGroupRef = useRef();
  const walkingRef = useRef(false);
  const [walking, setWalking] = useState(false);
  const roamRef = useRef({ x: npc.x, z: npc.z, dx: 0, dz: 0, timer: 1 + Math.random() * 2 });

  useFrame((_, delta) => {
    if (!npc.roam || !npcGroupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const st = roamRef.current;
    st.timer -= dt;
    if (st.timer <= 0) {
      if (Math.random() < 0.5) {
        st.dx = 0; st.dz = 0; st.timer = 2.2;
        if (walkingRef.current) { walkingRef.current = false; setWalking(false); }
      } else {
        const a = Math.random() * Math.PI * 2; st.dx = Math.cos(a); st.dz = Math.sin(a); st.timer = 2.4;
        if (!walkingRef.current) { walkingRef.current = true; setWalking(true); }
      }
    }
    if (st.dx !== 0 || st.dz !== 0) {
      const nx = st.x + st.dx * 1.05 * dt, nz = st.z + st.dz * 1.05 * dt;
      if (Math.hypot(nx - npc.x, nz - npc.z) < 3.0) {
        const surf = getSurfaceInfo(blockMap, nx, nz, legoPieces, biome, propsList);
        if (!surf.isWater) {
          st.x = nx; st.z = nz;
          npcGroupRef.current.position.set(nx, surf.y, nz);
          npcGroupRef.current.rotation.y = dampAngleY(npcGroupRef.current.rotation.y, Math.atan2(st.dx, st.dz), 8.5, dt);
        }
      }
    }
  });

  return (
    <group ref={npcGroupRef} position={[npc.x, npc.y, npc.z]} rotation={[0, npc.rot || 0, 0]} scale={meta.isKid ? [0.78, 0.78, 0.78] : [1, 1, 1]}>
      <SharedChibiAvatar
        position={[0, 0, 0]}
        isWalking={walking}
        gender={meta.gender || 'male'}
        hairStyle={meta.hairStyle || 'm_classic'}
        isSkirt={Boolean(meta.isSkirt)}
        emote={isBandPlaying && meta.isBand ? 'dance' : null}
        shirtColor={meta.shirt}
        pantsColor={meta.pants}
        hairColor={meta.hair}
        nameTagTexture={nameTagTex}
        onClick={(e) => { e.stopPropagation(); if (mode === 'break') onRemoveNpc(npc.id); else onSelectNpc(meta); }}
      />
      {meta.hatType && <LegoNpcHatAccessory hatType={meta.hatType} />}
    </group>
  );
}

const _pCamDir = new THREE.Vector3();
const _pCamRight = new THREE.Vector3();
const _pMove = new THREE.Vector3();
const _pUp = new THREE.Vector3(0, 1, 0);
const _pCamGoal = new THREE.Vector3();

function PlayerRig({
  blockMap, propsList, legoPieces, trees, biome, worldRadius, walkTarget, clearWalkTarget, joyVecRef, jumpReqRef,
  playerPosRef, playerRotRef, playerName, avatarConfig, controlsRef, soundMuted,
  onSwimChange, onWaterSplash, onInsideChapelChange, onSyncPos
}) {
  const playerGroupRef = useRef();
  const keysRef = useRef({});
  const velRef = useRef({ x: 0, z: 0 });
  const vyRef = useRef(0);
  const groundedRef = useRef(true);
  const coyoteRef = useRef(0);
  const jumpBufRef = useRef(0);
  const stepTimerRef = useRef(0);
  const walkingRef = useRef(false);
  const swimRef = useRef(false);
  const [walkingState, setWalkingState] = useState(false);
  const [swimming, setSwimming] = useState(false);
  const nameTagTex = useMemo(() => makeNameTagTex(`나 · ${playerName}`, '#38BDF8'), [playerName]);

  useEffect(() => () => nameTagTex.dispose(), [nameTagTex]);

  useEffect(() => {
    const down = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      keysRef.current[e.code] = true;
      if (e.code === 'Space') { e.preventDefault(); jumpReqRef.current = true; }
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
  }, [jumpReqRef]);

  useFrame(({ camera, clock }, delta) => {
    if (!playerGroupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const maxSpeed = swimRef.current ? 3.8 : 5.8;
    let vx = 0, vz = 0;
    const k = keysRef.current;
    if (k.KeyW || k.ArrowUp) vz -= 1;
    if (k.KeyS || k.ArrowDown) vz += 1;
    if (k.KeyA || k.ArrowLeft) vx -= 1;
    if (k.KeyD || k.ArrowRight) vx += 1;
    if (Math.abs(joyVecRef.current.x) > 0.08 || Math.abs(joyVecRef.current.z) > 0.08) {
      vx = joyVecRef.current.x;
      vz = joyVecRef.current.z;
    }

    const [cx, cy, cz] = playerPosRef.current;
    let targetVx = 0, targetVz = 0;

    if (vx !== 0 || vz !== 0) {
      if (walkTarget) clearWalkTarget();
      camera.getWorldDirection(_pCamDir);
      _pCamDir.y = 0;
      if (_pCamDir.lengthSq() < 0.0001) _pCamDir.set(0, 0, -1);
      _pCamDir.normalize();
      _pCamRight.crossVectors(_pCamDir, _pUp).normalize();
      _pMove.set(0, 0, 0).addScaledVector(_pCamDir, -vz).addScaledVector(_pCamRight, vx);
      const len = _pMove.length();
      if (len > 1) _pMove.divideScalar(len);
      targetVx = _pMove.x * maxSpeed;
      targetVz = _pMove.z * maxSpeed;
    } else if (walkTarget) {
      const dx = walkTarget[0] - cx, dz = walkTarget[1] - cz, dist = Math.hypot(dx, dz);
      if (dist > 0.14) {
        const decel = Math.min(1, dist / 0.9);
        targetVx = (dx / dist) * maxSpeed * Math.max(0.35, decel);
        targetVz = (dz / dist) * maxSpeed * Math.max(0.35, decel);
      } else {
        clearWalkTarget();
      }
    }

    // Smooth inertial velocity damping (crisp acceleration, zero sudden snapping)
    const accel = (targetVx !== 0 || targetVz !== 0) ? 14.0 : 16.0;
    const blend = 1 - Math.exp(-accel * dt);
    velRef.current.x += (targetVx - velRef.current.x) * blend;
    velRef.current.z += (targetVz - velRef.current.z) * blend;
    if (Math.abs(velRef.current.x) < 0.02) velRef.current.x = 0;
    if (Math.abs(velRef.current.z) < 0.02) velRef.current.z = 0;

    const isMoving = velRef.current.x !== 0 || velRef.current.z !== 0;
    let wantX = cx + velRef.current.x * dt;
    let wantZ = cz + velRef.current.z * dt;

    if (isMoving) {
      const targetRot = Math.atan2(velRef.current.x, velRef.current.z);
      playerRotRef.current = targetRot;
      playerGroupRef.current.rotation.y = dampAngleY(playerGroupRef.current.rotation.y, targetRot, 14.0, dt);
    }

    // Coyote time & jump buffer (0.12s each) for AAA responsive jumping
    if (groundedRef.current) coyoteRef.current = 0.12;
    else coyoteRef.current = Math.max(0, coyoteRef.current - dt);

    if (jumpReqRef.current) {
      jumpReqRef.current = false;
      jumpBufRef.current = 0.12;
    } else {
      jumpBufRef.current = Math.max(0, jumpBufRef.current - dt);
    }

    if (jumpBufRef.current > 0 && (coyoteRef.current > 0 || swimRef.current)) {
      vyRef.current = swimRef.current ? 6.8 : 8.0;
      groundedRef.current = false;
      coyoteRef.current = 0;
      jumpBufRef.current = 0;
      playSfx(swimRef.current ? 'splash' : 'jump', soundMuted);
      if (swimRef.current && onWaterSplash) onWaterSplash(cx, cy + 0.25, cz);
    }

    vyRef.current -= (swimRef.current ? 14.0 : 22.0) * dt;
    let ny = cy + vyRef.current * dt;

    const maxBound = worldRadius - 0.55;
    wantX = THREE.MathUtils.clamp(wantX, -maxBound, maxBound);
    wantZ = THREE.MathUtils.clamp(wantZ, -maxBound, maxBound);

    const onMeadowBridge =
      biome === 'meadow' &&
      Math.abs(cz - MEADOW_BRIDGE_SPEC.centerZ) <= 1.05 &&
      cx >= -3.35 && cx <= 3.35 &&
      cy >= MEADOW_BRIDGE_SPEC.baseY - 0.15;
    if (onMeadowBridge && wantX >= -3.15 && wantX <= 3.15) {
      wantZ = THREE.MathUtils.clamp(wantZ, MEADOW_BRIDGE_SPEC.centerZ - 0.82, MEADOW_BRIDGE_SPEC.centerZ + 0.82);
    }

    const canStepTo = (tx, tz) => {
      if (Math.abs(tx) > maxBound || Math.abs(tz) > maxBound) return false;
      const targetSurf = getSurfaceInfo(blockMap, tx, tz, legoPieces, biome, propsList);
      if (targetSurf.y - cy > 0.68) return false;
      return canPlayerMoveTo(blockMap, propsList, Math.max(cy, ny, targetSurf.y - 0.1), tx, tz, worldRadius, legoPieces, trees, biome);
    };

    let nx = cx, nz = cz;
    if (isMoving) {
      if (canStepTo(wantX, cz)) nx = wantX; else velRef.current.x = 0;
      if (canStepTo(nx, wantZ)) nz = wantZ; else velRef.current.z = 0;
      if (nx === cx && nz === cz && walkTarget) clearWalkTarget();
    }

    const surf = getSurfaceBelow(blockMap, nx, Math.max(cy, ny) + 0.72, nz, legoPieces, biome, propsList);
    if (ny <= surf.y) {
      ny = surf.y;
      vyRef.current = 0;
      groundedRef.current = true;
    } else {
      groundedRef.current = false;
    }

    const nowInWater = surf.isWater && ny <= surf.y + 0.32;
    if (nowInWater !== swimRef.current) {
      swimRef.current = nowInWater;
      setSwimming(nowInWater);
      onSwimChange(nowInWater);
      if (nowInWater) {
        playSfx('splash', soundMuted);
        if (onWaterSplash) onWaterSplash(nx, ny + 0.2, nz);
      }
    }

    onInsideChapelChange(nx >= 5.2 && nx <= 10.8 && nz >= 2.2 && nz <= 8.8);

    const actuallyMoved = Math.abs(nx - cx) > 0.0008 || Math.abs(nz - cz) > 0.0008;
    if (actuallyMoved && (groundedRef.current || nowInWater)) {
      stepTimerRef.current += dt;
      if (stepTimerRef.current >= (nowInWater ? 0.36 : 0.32)) {
        stepTimerRef.current = 0;
        playSfx(nowInWater ? 'splash' : 'step', soundMuted);
        if (nowInWater && onWaterSplash) onWaterSplash(nx, ny + 0.18, nz);
      }
    }

    const targetPitch = nowInWater ? (actuallyMoved ? 0.88 : 0.22) : 0;
    const targetRoll = nowInWater && actuallyMoved ? Math.sin(clock.elapsedTime * 6.5) * 0.18 : 0;
    playerGroupRef.current.rotation.x = THREE.MathUtils.lerp(playerGroupRef.current.rotation.x, targetPitch, dt * 9);
    playerGroupRef.current.rotation.z = THREE.MathUtils.lerp(playerGroupRef.current.rotation.z, targetRoll, dt * 9);

    const bobOffset = nowInWater ? -0.26 + Math.sin(clock.elapsedTime * 3.8) * 0.055 : 0;
    const renderY = ny + bobOffset;

    if (actuallyMoved || Math.abs(ny - cy) > 0.003 || nowInWater) {
      playerPosRef.current = [nx, ny, nz];
      playerGroupRef.current.position.set(nx, renderY, nz);
      if (walkingRef.current !== actuallyMoved) {
        walkingRef.current = actuallyMoved;
        setWalkingState(actuallyMoved);
      }
      if (controlsRef.current && (actuallyMoved || Math.abs(ny - cy) > 0.003)) {
        camera.position.x += nx - cx;
        camera.position.y += ny - cy;
        camera.position.z += nz - cz;
        _pCamGoal.set(nx, ny + 0.92, nz);
        controlsRef.current.target.lerp(_pCamGoal, Math.min(1, dt * 14));
        controlsRef.current.update();
      }
      if (actuallyMoved || Math.abs(ny - cy) > 0.003) onSyncPos(nx, ny, nz);
    } else if (walkingRef.current) {
      walkingRef.current = false;
      setWalkingState(false);
    }
  });

  return (
    <group ref={playerGroupRef} position={[2, 0.5, 5]} rotation={[0, Math.PI, 0]}>
      <SharedChibiAvatar
        position={[0, 0, 0]}
        rotationY={0}
        isWalking={walkingState}
        isSwimming={swimming}
        gender={avatarConfig.gender}
        hairStyle={avatarConfig.hairStyle}
        isSkirt={Boolean(avatarConfig.isSkirt)}
        hasSunglasses={Boolean(avatarConfig.hasSunglasses)}
        santaHat={avatarConfig.hasSantaHat !== false}
        festiveScarf={Boolean(avatarConfig.hasSantaHat !== false)}
        shirtColor={avatarConfig.shirtColor}
        pantsColor={avatarConfig.pantsColor}
        hairColor={avatarConfig.hairColor}
        nameTagTexture={nameTagTex}
      />
    </group>
  );
}

// =====================================================================
// 11. 메인 7층 LEGO 메트로 시티 & 브릭월드 (126종 GLB 배치 지원)
// =====================================================================
export default function SkyGarden7F({ setActiveScreen, onChangeFloor, onExitHome }) {
  const authUser = useAppStore((s) => s.authUser);
  const playerName = authUser?.name || localStorage.getItem('login_user_name') || '정신동';
  const isMobile = useMemo(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false), []);

  const clientIdRef = useRef(`ow7f_${playerName}_${Math.random().toString(36).slice(2, 8)}`);
  const controlsRef = useRef();
  const channelRef = useRef(null);
  const lastSyncRef = useRef(0);
  const playerPosRef = useRef([2, 0.5, 5]);
  const playerRotRef = useRef(Math.PI);
  const joyVecRef = useRef({ x: 0, z: 0 });
  const jumpReqRef = useRef(false);
  const camCommandRef = useRef(null);
  const blockHpRef = useRef({});
  const bandTimerRef = useRef(null);

  const [avatarConfig] = useState(() => {
    try { const s = localStorage.getItem('gtc_metaverse_avatar_v1'); return s ? { ...DEFAULT_AVATAR, ...JSON.parse(s) } : DEFAULT_AVATAR; }
    catch { return DEFAULT_AVATAR; }
  });

  const [world, setWorld] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_WORLD);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return generateBiomeWorld('meadow', 18);
  });

  const [meta, setMeta] = useState(() => {
    try { const saved = localStorage.getItem(STORAGE_KEY_META); if (saved) return { ...DEFAULT_META, ...JSON.parse(saved) }; } catch (_) {}
    return DEFAULT_META;
  });

  // ★ 블렌더 126종 manifest.json 자동 로드
  const [glbManifest, setGlbManifest] = useState(null);
  const [glbCat, setGlbCat] = useState('vehicles');
  const [selectedGlbItem, setSelectedGlbItem] = useState(null);

  useEffect(() => {
    fetch('/models/manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setGlbManifest(data);
          if (data.vehicles && data.vehicles.length > 0) setSelectedGlbItem(data.vehicles[0]);
        }
      })
      .catch(() => {});
  }, []);

  const { ctxStatus, setCtxStatus, canvasKey, recover } = useSafeCanvasStatus();
  const [bursts, setBursts] = useState([]);
  const [soundMuted, setSoundMuted] = useState(false);
  const [creativeMode, setCreativeMode] = useState(true);
  const [camPreset, setCamPreset] = useState('behind');
  const [mode, setMode] = useState('walk');

  // ★ BrickLink Studio / Mecabricks 급 프로 브릭 조립 상태
  const [partCatFilter, setPartCatFilter] = useState('all');
  const [colorFinishFilter, setColorFinishFilter] = useState('all'); // 'all' | 'solid' | 'trans' | 'metal'
  const [selectedPartShape, setSelectedPartShape] = useState('brick_2x4');
  const [selectedColor, setSelectedColor] = useState('#C91A09');
  const [selectedFinish, setSelectedFinish] = useState('solid');
  const [selectedBlueprint, setSelectedBlueprint] = useState(LEGO_BLUEPRINTS[0]);
  const [layerOffset, setLayerOffset] = useState(0); // ±0.20 (1 plate) 단위 높이 오프셋
  const [ghostPos, setGhostPos] = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  const [propCatFilter, setPropCatFilter] = useState('전체');
  const [selectedProp, setSelectedProp] = useState('lego_car_red');
  const [selectedCrop, setSelectedCrop] = useState('rice');
  const [selectedAnimal, setSelectedAnimal] = useState('elephant');
  const [selectedNpcType, setSelectedNpcType] = useState('police');
  const [propRot, setPropRot] = useState(0);

  const [isSwimming, setIsSwimming] = useState(false);
  const [isInsideChapel, setIsInsideChapel] = useState(false);
  const [isBandPlaying, setIsBandPlaying] = useState(false);
  const [walkTarget, setWalkTarget] = useState(null);
  const [timeOfDay, setTimeOfDay] = useState('day');
  const [toastMsg, setToastMsg] = useState('');

  const [showCraftModal, setShowCraftModal] = useState(false);
  const [showQuestModal, setShowQuestModal] = useState(false);
  const [showBiomeModal, setShowBiomeModal] = useState(false);
  const [showFloorModal, setShowFloorModal] = useState(false);
  const [selectedNpcDialog, setSelectedNpcDialog] = useState(null);
  const [remotePeers, setRemotePeers] = useState([]);

  const worldRadius = world.radius || 18;
  const legoPieces = world.legoPieces || [];
  const worldTrees = world.trees || [];

  const xmasExtraProps = useMemo(() => [
    { id: 'xmas_tree_giant', cat: '장식', label: '초대형 성탄트리', icon: '🎄' },
    { id: 'xmas_sleigh', cat: '장식', label: '산타썰매·루돌프', icon: '🛷' },
    { id: 'xmas_snowman', cat: '장식', label: '레고 눈사람', icon: '⛄' },
    { id: 'xmas_fireplace', cat: '가구', label: '성탄 벽난로', icon: '🔥' },
    { id: 'xmas_gifts', cat: '장식', label: '리본 선물세트', icon: '🎁' },
    { id: 'xmas_candycane', cat: '장식', label: '캔디케인', icon: '🍬' },
    { id: 'xmas_express_truck', cat: '차량', label: '산타 익스프레스', icon: '🚚' },
    { id: 'lego_suv_xmas', cat: '차량', label: '성탄트리 SUV', icon: '🚙' }
  ], []);

  const allPropsCatalog = useMemo(() => [...xmasExtraProps, ...PROP_CATALOG], [xmasExtraProps]);

  const filteredProps = useMemo(() => {
    if (propCatFilter === '전체') return allPropsCatalog;
    return allPropsCatalog.filter((p) => p.cat === propCatFilter);
  }, [propCatFilter, allPropsCatalog]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 2800);
  }, []);

  const spawnBrickBurst = useCallback((x, y, z, color = '#F2CD37', isWater = false) => {
    const id = `bst_${Date.now()}_${Math.random()}`;
    const count = isWater ? 7 : 6;
    const pieces = Array.from({ length: count }).map(() => ({
      vel: [(Math.random() - 0.5) * 4.2, 2.4 + Math.random() * 2.6, (Math.random() - 0.5) * 4.2]
    }));
    setBursts((prev) => [...prev.slice(-8), { id, x, y, z, color, isWater, pieces }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 520);
  }, []);

  const handleWaterSplash = useCallback((x, y, z) => spawnBrickBurst(x, y, z, '#7DD3FC', true), [spawnBrickBurst]);

  const updateWorld = useCallback((updater, broadcast = true) => {
    setWorld((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try { localStorage.setItem(STORAGE_KEY_WORLD, JSON.stringify(next)); } catch (_) {}
      if (broadcast && channelRef.current) {
        channelRef.current.send({ type: 'broadcast', event: 'openworld_sync_7f', payload: { sender: clientIdRef.current, world: next } }).catch(() => {});
      }
      return next;
    });
  }, []);

  const updateMeta = useCallback((updater) => {
    setMeta((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try { localStorage.setItem(STORAGE_KEY_META, JSON.stringify(next)); } catch (_) {}
      return next;
    });
  }, []);

  const completeQuest = useCallback((qid) => {
    const q = VILLAGE_QUESTS.find((x) => x.id === qid);
    if (!q) return;
    setMeta((prev) => {
      if (prev.quests[qid]) return prev;
      const next = { ...prev, hearts: prev.hearts + q.reward, quests: { ...prev.quests, [qid]: true } };
      try { localStorage.setItem(STORAGE_KEY_META, JSON.stringify(next)); } catch (_) {}
      playSfx('fanfare', soundMuted);
      showToast(`퀘스트 완료: [${q.title}] ❤️ +${q.reward}`);
      return next;
    });
  }, [showToast, soundMuted]);

  const toggleBandPlay = useCallback(() => {
    if (isBandPlaying) { clearInterval(bandTimerRef.current); setIsBandPlaying(false); return; }
    setIsBandPlaying(true);
    completeQuest('q_band');
    showToast('좋은나무 레고 찬양악단 합주가 시작되었습니다!');
    let step = 0;
    const chords = [[261.63, 329.63, 392.0, 523.25], [220.0, 261.63, 329.63, 440.0], [174.61, 220.0, 261.63, 349.23], [196.0, 246.94, 293.66, 392.0]];
    const playStep = () => {
      if (soundMuted) return;
      try {
        const ctx = getAudioCtx(); if (!ctx) return;
        const now = ctx.currentTime;
        chords[step % chords.length].forEach((freq, i) => {
          const osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.type = i === 0 ? 'sine' : 'triangle'; osc.frequency.setValueAtTime(freq, now + i * 0.04);
          gain.gain.setValueAtTime(0.032, now + i * 0.04); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
          osc.connect(gain); gain.connect(ctx.destination); osc.start(now + i * 0.04); osc.stop(now + 0.75);
        });
        step++;
      } catch (_) {}
    };
    playStep();
    bandTimerRef.current = setInterval(playStep, 850);
  }, [isBandPlaying, completeQuest, showToast, soundMuted]);

  useEffect(() => () => clearInterval(bandTimerRef.current), []);

  const handleExpandWorld = () => {
    const nextR = worldRadius < 24 ? 24 : worldRadius < 30 ? 30 : 30;
    if (nextR === worldRadius) return showToast('이미 최대 크기(61×61)로 확장된 레고 월드입니다!');
    updateWorld((prev) => expandWorldTerrain(prev, nextR), true);
    playSfx('fanfare', soundMuted);
    showToast(`레고 월드가 ${nextR * 2 + 1}×${nextR * 2 + 1} 크기로 확장되었습니다!`);
  };

  const filteredLegoShapes = useMemo(() => {
    if (partCatFilter === 'all') return ULTRA_LEGO_SHAPES;
    return ULTRA_LEGO_SHAPES.filter((s) => s.cat === partCatFilter);
  }, [partCatFilter]);

  const filteredLegoColors = useMemo(() => {
    if (colorFinishFilter === 'all') return OFFICIAL_LEGO_COLORS;
    return OFFICIAL_LEGO_COLORS.filter((c) => c.finish === colorFinishFilter);
  }, [colorFinishFilter]);

  const isGhostPlacementValid = useMemo(() => {
    if (!ghostPos) return true;
    const [gx, gy, gz] = ghostPos;
    if (Math.abs(gx) > worldRadius || Math.abs(gz) > worldRadius || gy < -4 || gy > 22) return false;
    const [px, py, pz] = playerPosRef.current;
    const b = getUltraPieceBounds({ shape: selectedPartShape, x: gx, y: gy, z: gz, rot: propRot });
    if (px >= b.minX - 0.16 && px <= b.maxX + 0.16 && pz >= b.minZ - 0.16 && pz <= b.maxZ + 0.16 && b.maxY > py + 0.25 && b.minY < py + 1.15) {
      return false;
    }
    return true;
  }, [ghostPos, worldRadius, selectedPartShape, propRot]);

  const pushLegoHistory = useCallback((snapshotPieces) => {
    setUndoStack((prev) => [...prev.slice(-59), snapshotPieces]);
    setRedoStack([]);
  }, []);

  const handleAddLegoPiece = useCallback((x, y, z) => {
    if (Math.abs(x) > worldRadius || Math.abs(z) > worldRadius || y < -4 || y > 22) return;
    const candidate = {
      id: `lp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      shape: selectedPartShape,
      color: selectedColor,
      finish: selectedFinish,
      x,
      y: Number(y.toFixed(2)),
      z,
      rot: propRot
    };
    const [px, py, pz] = playerPosRef.current;
    const b = getUltraPieceBounds(candidate);
    if (px >= b.minX - 0.16 && px <= b.maxX + 0.16 && pz >= b.minZ - 0.16 && pz <= b.maxZ + 0.16 && b.maxY > py + 0.25 && b.minY < py + 1.15) {
      return showToast('피규어와 겹치는 위치에는 브릭을 놓을 수 없습니다.');
    }
    pushLegoHistory(world.legoPieces || []);
    updateWorld((prev) => ({ ...prev, legoPieces: [...(prev.legoPieces || []), candidate] }));
    playSfx('place', soundMuted);
    spawnBrickBurst(x, y + 0.25, z, selectedColor, false);
  }, [worldRadius, selectedPartShape, selectedColor, selectedFinish, propRot, world.legoPieces, pushLegoHistory, updateWorld, soundMuted, spawnBrickBurst, showToast]);

  const handlePlaceBlueprint = useCallback((bx, by, bz) => {
    if (!selectedBlueprint) return;
    const cosR = Math.cos(propRot);
    const sinR = Math.sin(propRot);
    const baseTs = Date.now();
    const newParts = selectedBlueprint.parts.map((pt, idx) => {
      const rx = pt.dx * cosR + pt.dz * sinR;
      const rz = -pt.dx * sinR + pt.dz * cosR;
      return {
        id: `bp_${baseTs}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
        shape: pt.shape,
        color: pt.color,
        finish: pt.finish || null,
        x: Math.round((bx + rx) * 4) / 4,
        y: Number((by + pt.dy).toFixed(2)),
        z: Math.round((bz + rz) * 4) / 4,
        rot: ((pt.rot || 0) + propRot) % (Math.PI * 2)
      };
    });
    pushLegoHistory(world.legoPieces || []);
    updateWorld((prev) => ({ ...prev, legoPieces: [...(prev.legoPieces || []), ...newParts] }));
    playSfx('fanfare', soundMuted);
    spawnBrickBurst(bx, by + 0.6, bz, '#F2CD37', false);
    showToast(`[${selectedBlueprint.label}] ${newParts.length}개 브릭 즉시 조립 완료`);
  }, [selectedBlueprint, propRot, world.legoPieces, pushLegoHistory, updateWorld, soundMuted, spawnBrickBurst, showToast]);

  const handlePickEyedropper = useCallback((part) => {
    if (!part) return;
    if (part.shape && ULTRA_SHAPE_MAP[part.shape]) setSelectedPartShape(part.shape);
    if (part.color) setSelectedColor(part.color);
    if (part.finish) setSelectedFinish(part.finish);
    setMode('build');
    playSfx('place', soundMuted);
    showToast(`스포이드 복사: ${ULTRA_SHAPE_MAP[part.shape]?.label || part.shape}`);
  }, [soundMuted, showToast]);

  const handleUndoLego = useCallback(() => {
    if (undoStack.length === 0) return showToast('되돌릴 작업이 없습니다.');
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r.slice(-59), world.legoPieces || []]);
    updateWorld((prev) => ({ ...prev, legoPieces: prevSnapshot }));
    playSfx('break', soundMuted);
  }, [undoStack, world.legoPieces, updateWorld, soundMuted, showToast]);

  const handleRedoLego = useCallback(() => {
    if (redoStack.length === 0) return showToast('다시 실행할 작업이 없습니다.');
    const nextSnapshot = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u.slice(-59), world.legoPieces || []]);
    updateWorld((prev) => ({ ...prev, legoPieces: nextSnapshot }));
    playSfx('place', soundMuted);
  }, [redoStack, world.legoPieces, updateWorld, soundMuted, showToast]);

  const handleRemoveLegoPiece = useCallback((id) => {
    pushLegoHistory(world.legoPieces || []);
    updateWorld((prev) => {
      const target = (prev.legoPieces || []).find((p) => p.id === id);
      if (target) spawnBrickBurst(target.x, target.y + 0.2, target.z, target.color || '#C91A09', false);
      return { ...prev, legoPieces: (prev.legoPieces || []).filter((p) => p.id !== id) };
    });
    playSfx('break', soundMuted);
  }, [world.legoPieces, pushLegoHistory, updateWorld, soundMuted, spawnBrickBurst]);

  // ★ BrickLink Studio / Mecabricks 표준 단축키 (R 회전 · Q/E 높이 1플레이트 · Ctrl+Z/Y · I 스포이드 · B 조립 · V 이동 · X 분해)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedoLego();
        else handleUndoLego();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        handleRedoLego();
        return;
      }
      if (key === 'r' && (mode === 'build' || mode === 'blueprint' || mode === 'prop' || mode === 'glb' || mode === 'npc')) {
        e.preventDefault();
        setPropRot((r) => (r + Math.PI / 2) % (Math.PI * 2));
        playSfx('place', soundMuted);
      } else if (key === 'e' && (mode === 'build' || mode === 'blueprint')) {
        e.preventDefault();
        setLayerOffset((v) => Number(Math.min(6, v + LEGO_SPEC.PLATE_H).toFixed(2)));
      } else if (key === 'q' && (mode === 'build' || mode === 'blueprint')) {
        e.preventDefault();
        setLayerOffset((v) => Number(Math.max(-2, v - LEGO_SPEC.PLATE_H).toFixed(2)));
      } else if (key === 'i') {
        setMode('eyedropper');
      } else if (key === 'b') {
        setMode('build');
      } else if (key === 'v' || key === 'escape') {
        setMode('walk');
        setGhostPos(null);
      } else if (key === 'x' || e.key === 'Delete') {
        setMode('break');
        setGhostPos(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, soundMuted, handleUndoLego, handleRedoLego]);

  const handleMineBlock = useCallback((x, y, z) => {
    if (y <= -5) return showToast('단단한 지하 암반은 부술 수 없습니다!');
    const k = blockKey(x, y, z);
    const oldType = world.blocks[k];
    if (!oldType) return;
    const bMeta = BLOCK_MAP_META[oldType];
    if (bMeta?.unbreakable) return showToast('단단한 지하 암반은 부술 수 없습니다!');

    const maxHp = bMeta?.hp || 1;
    const curHp = (blockHpRef.current[k] ?? maxHp) - 1;
    if (curHp > 0) {
      blockHpRef.current[k] = curHp;
      playSfx('hit', soundMuted);
      showToast(`[${bMeta?.label}] 분해 중... (남은 타격 ${curHp})`);
      return;
    }

    delete blockHpRef.current[k];
    updateWorld((prev) => { const nb = { ...prev.blocks }; delete nb[k]; return { ...prev, blocks: nb }; });
    playSfx('break', soundMuted);
    spawnBrickBurst(x, y + 0.2, z, bMeta?.color || '#A0A5A9', false);
    const dropKey = bMeta?.drop;
    if (dropKey) {
      updateMeta((prev) => ({ ...prev, materials: { ...prev.materials, [dropKey]: (prev.materials[dropKey] || 0) + 1 } }));
      if (oldType.startsWith('ore_')) { showToast(`[${bMeta.label}] 채굴 성공! ${MATERIAL_META[dropKey]?.icon} +1`); completeQuest('q_mine'); }
    }
  }, [world.blocks, updateWorld, updateMeta, showToast, soundMuted, completeQuest, spawnBrickBurst]);

  const handleWaterCrop = useCallback((crop) => {
    updateWorld((prev) => ({ ...prev, blocks: { ...prev.blocks, [blockKey(crop.x, crop.y - 1, crop.z)]: 'wet_soil' }, crops: prev.crops.map((c) => (c.id === crop.id ? { ...c, watered: true, plantedAt: Date.now() - 4000 } : c)) }));
    playSfx('water', soundMuted); showToast('물을 주었습니다! 레고 작물이 쑥쑥 자랍니다.'); completeQuest('q_water');
  }, [updateWorld, soundMuted, showToast, completeQuest]);

  const handleWaterSoil = useCallback((x, y, z) => {
    const t = world.blocks[blockKey(x, y, z)];
    if (t === 'farm_soil' || t === 'dirt' || t === 'grass') {
      updateWorld((prev) => ({ ...prev, blocks: { ...prev.blocks, [blockKey(x, y, z)]: 'wet_soil' }, crops: prev.crops.map((c) => (c.x === x && c.z === z ? { ...c, watered: true } : c)) }));
      playSfx('water', soundMuted); completeQuest('q_water');
    }
  }, [world.blocks, updateWorld, soundMuted, completeQuest]);

  const handlePlantCrop = useCallback((x, y, z, cropType) => {
    if (Math.abs(x) > worldRadius || Math.abs(z) > worldRadius) return;
    const below = world.blocks[blockKey(x, y - 1, z)];
    if (below !== 'farm_soil' && below !== 'wet_soil' && below !== 'grass' && below !== 'dirt') return showToast('잔디나 텃밭 브릭 위에 심어주세요!');
    if (world.crops.some((c) => c.x === x && c.z === z)) return showToast('이미 작물이 심어져 있습니다.');
    const isAlreadyWet = below === 'wet_soil';
    updateWorld((prev) => ({ ...prev, blocks: { ...prev.blocks, [blockKey(x, y - 1, z)]: isAlreadyWet ? 'wet_soil' : 'farm_soil' }, crops: [...prev.crops, { id: `cp_${Date.now()}`, type: cropType, x, y, z, plantedAt: Date.now(), watered: isAlreadyWet }] }));
    playSfx('place', soundMuted);
  }, [world.blocks, world.crops, worldRadius, updateWorld, showToast, soundMuted]);

  const handleHarvestCrop = useCallback((crop) => {
    const cMeta = CROP_MAP_META[crop.type] || CROP_CATALOG[0];
    updateWorld((prev) => ({ ...prev, crops: prev.crops.filter((c) => c.id !== crop.id) }));
    updateMeta((prev) => {
      const nextProps = { ...prev.props };
      if (cMeta.bonusProp) nextProps[cMeta.bonusProp] = (nextProps[cMeta.bonusProp] || 0) + 1;
      return { ...prev, hearts: prev.hearts + cMeta.heartReward, materials: { ...prev.materials, [cMeta.harvestMat]: (prev.materials[cMeta.harvestMat] || 0) + 2 }, props: nextProps };
    });
    playSfx('harvest', soundMuted);
    showToast(`${cMeta.icon} [${cMeta.label}] 수확! ❤️+${cMeta.heartReward}`);
    completeQuest('q_harvest');
  }, [updateWorld, updateMeta, showToast, soundMuted, completeQuest]);

  const handleAddProp = useCallback((x, y, z, type, rot) => {
    if (Math.abs(x) > worldRadius || Math.abs(z) > worldRadius || y < -4 || y > 16) return;
    if (isCellOccupied(world.blocks, world.props, x, y, z, playerPosRef.current)) return showToast('다른 브릭이나 가구와 겹칩니다.');
    if (!creativeMode) {
      const owned = meta.props[type] || 0;
      if (owned <= 0) return showToast('보유한 아이템이 없습니다! 제작대에서 만들어 주세요.');
      updateMeta((prev) => ({ ...prev, props: { ...prev.props, [type]: owned - 1 } }));
    }
    const nextProps = [...world.props, { id: `pr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, type, x, y, z, rot, open: false }];
    updateWorld((prev) => ({ ...prev, props: nextProps }));
    playSfx('place', soundMuted);
    const roomNotice = detectRoomAt(world.blocks, nextProps, x, y, z);
    if (roomNotice) { playSfx('fanfare', soundMuted); showToast(roomNotice); }
  }, [world.blocks, world.props, worldRadius, creativeMode, meta.props, updateWorld, updateMeta, showToast, soundMuted]);

  // ★ 126종 블렌더 GLB 직접 배치 핸들러
  const handleAddGlbProp = useCallback((x, y, z, glbItem, rot) => {
    if (!glbItem || Math.abs(x) > worldRadius || Math.abs(z) > worldRadius || y < -4 || y > 16) return;
    const nextProps = [
      ...world.props,
      {
        id: `glb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'custom_glb',
        glbUrl: glbItem.url,
        scale: 0.9,
        x, y, z, rot
      }
    ];
    updateWorld((prev) => ({ ...prev, props: nextProps }));
    playSfx('place', soundMuted);
    showToast(`[${glbItem.label}] 배치 완료!`);
  }, [world.props, worldRadius, updateWorld, soundMuted, showToast]);

  const handleToggleDoor = useCallback((id) => { updateWorld((prev) => ({ ...prev, props: prev.props.map((p) => (p.id === id ? { ...p, open: !p.open } : p)) })); playSfx('door', soundMuted); }, [updateWorld, soundMuted]);
  const handleRemoveProp = useCallback((id) => { updateWorld((prev) => ({ ...prev, props: prev.props.filter((p) => p.id !== id) })); playSfx('break', soundMuted); }, [updateWorld, soundMuted]);
  const handleRemoveCrop = useCallback((id) => { updateWorld((prev) => ({ ...prev, crops: prev.crops.filter((c) => c.id !== id) })); playSfx('break', soundMuted); }, [updateWorld, soundMuted]);
  const handleAddAnimal = useCallback((x, z, type) => { updateWorld((prev) => ({ ...prev, animals: [...prev.animals, { id: `ani_${Date.now()}`, type, x, z, level: 1 }] })); playAnimalSfx(type, soundMuted); }, [updateWorld, soundMuted]);
  const handlePetAnimal = useCallback((animal, aMeta) => {
    const nextLv = Math.min(5, (animal.level || 1) + 1);
    updateWorld((prev) => ({ ...prev, animals: prev.animals.map((a) => (a.id === animal.id ? { ...a, level: nextLv } : a)) }));
    updateMeta((prev) => ({ ...prev, hearts: prev.hearts + aMeta.heartReward }));
    playAnimalSfx(animal.type, soundMuted);
    showToast(`${aMeta.sound} ${aMeta.msg} (Lv.${nextLv} · ❤️+${aMeta.heartReward})`);
    completeQuest('q_pet');
  }, [updateWorld, updateMeta, showToast, soundMuted, completeQuest]);
  const handleRemoveAnimal = useCallback((id) => { updateWorld((prev) => ({ ...prev, animals: prev.animals.filter((a) => a.id !== id) })); playSfx('break', soundMuted); }, [updateWorld, soundMuted]);
  const handleAddNpc = useCallback((x, y, z, type, rot) => { updateWorld((prev) => ({ ...prev, npcs: [...prev.npcs, { id: `npc_${Date.now()}`, type, x, y, z, rot, roam: true }] })); playSfx('place', soundMuted); }, [updateWorld, soundMuted]);
  const handleRemoveNpc = useCallback((id) => { updateWorld((prev) => ({ ...prev, npcs: prev.npcs.filter((n) => n.id !== id) })); playSfx('break', soundMuted); }, [updateWorld, soundMuted]);

  const handleOpenChest = useCallback((chest) => {
    if (meta.openedChests[chest.id]) return;
    updateMeta((prev) => {
      const nextMats = { ...prev.materials };
      Object.entries(chest.reward || {}).forEach(([k, v]) => { nextMats[k] = (nextMats[k] || 0) + v; });
      return { ...prev, hearts: prev.hearts + (chest.hearts || 25), materials: nextMats, openedChests: { ...prev.openedChests, [chest.id]: true } };
    });
    playSfx('fanfare', soundMuted);
    showToast(`[${chest.label}] 발견! ❤️ +${chest.hearts}`);
  }, [meta.openedChests, updateMeta, showToast, soundMuted]);

  const handleCraftItem = (propItem) => {
    const recipe = propItem.recipe || {};
    for (const [mat, need] of Object.entries(recipe)) {
      if ((meta.materials[mat] || 0) < need) return showToast(`${MATERIAL_META[mat]?.label || mat} 재료가 부족합니다!`);
    }
    updateMeta((prev) => {
      const nextMats = { ...prev.materials };
      Object.entries(recipe).forEach(([m, n]) => { nextMats[m] -= n; });
      return { ...prev, materials: nextMats, props: { ...prev.props, [propItem.id]: (prev.props[propItem.id] || 0) + 1 } };
    });
    playSfx('fanfare', soundMuted);
    showToast(`[${propItem.label}] 제작 완료!`);
  };

  const handleSwitchBiome = (biomeId) => {
    updateWorld(generateBiomeWorld(biomeId, worldRadius), true);
    setShowBiomeModal(false);
    playSfx('fanfare', soundMuted);
    const names = { city: '레고 메트로 시티 & 중앙공원', meadow: '레고 초원 마을 & 사파리', desert: '레고 사막 오아시스', snow: '레고 설원 얼음호수' };
    showToast(`[${names[biomeId] || biomeId}] 월드로 이동했습니다!`);
  };

  useEffect(() => {
    if (!supabase) return;
    const ch = supabase.channel('metaverse_skygarden_7f', { config: { presence: { key: clientIdRef.current } } });
    channelRef.current = ch;
    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState(), peers = [];
      Object.keys(state).forEach((k) => { if (k !== clientIdRef.current && state[k]?.length) peers.push(state[k][state[k].length - 1]); });
      setRemotePeers(peers);
    })
      .on('broadcast', { event: 'openworld_sync_7f' }, ({ payload }) => { if (payload && payload.sender !== clientIdRef.current && payload.world) setWorld(payload.world); })
      .subscribe((s) => { if (s === 'SUBSCRIBED') { const [px, py, pz] = playerPosRef.current; ch.track({ clientId: clientIdRef.current, name: playerName, x: px, y: py, z: pz, avatar: avatarConfig }); } });
    return () => { supabase.removeChannel(ch); channelRef.current = null; };
  }, [playerName, avatarConfig]);

  const handleSyncPos = useCallback((x, y, z) => {
    const now = Date.now();
    if (now - lastSyncRef.current < 220 || !channelRef.current) return;
    lastSyncRef.current = now;
    channelRef.current.track({ clientId: clientIdRef.current, name: playerName, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), avatar: avatarConfig }).catch(() => {});
  }, [playerName, avatarConfig]);

  const stopUiEvent = (e) => e.stopPropagation();
  const villageLevel = Math.floor(meta.hearts / 50) + 1;
  const isNight = timeOfDay === 'night';
  const bgHex = isNight ? '#0B1324' : timeOfDay === 'sunset' ? '#E59866' : world.biome === 'snow' ? '#CBE4F5' : world.biome === 'desert' ? '#F2D7A0' : world.biome === 'city' ? '#A7D8F5' : '#8FD3F4';

  const currentGlbList = (glbManifest && glbManifest[glbCat]) || [];

  return (
    <div translate="no" style={{ backgroundColor: bgHex }} className="notranslate w-full h-full relative overflow-hidden select-none font-sans">
      {toastMsg && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-slate-900/95 border border-amber-400/60 text-amber-200 text-xs font-black shadow-2xl pointer-events-none whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* 1. 상단 HUD */}
      <header onPointerDown={stopUiEvent} onTouchStart={stopUiEvent} className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
          <button type="button" onClick={() => (onExitHome ? onExitHome() : setActiveScreen && setActiveScreen('home'))} className="h-8 px-2.5 rounded-xl bg-slate-900/90 border border-white/15 text-white text-[11px] font-black cursor-pointer whitespace-nowrap shrink-0">◀ 7F</button>
          <button type="button" onClick={() => setShowQuestModal(true)} className="h-8 px-2.5 rounded-xl bg-amber-400 text-stone-950 text-[11px] font-black shadow-md cursor-pointer whitespace-nowrap shrink-0">Lv.{villageLevel} · ❤️{meta.hearts}</button>
          {isSwimming && <span className="h-8 px-2 rounded-xl bg-sky-500 text-white text-[11px] font-black flex items-center shadow-lg whitespace-nowrap shrink-0">🏊 수영</span>}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x max-w-[60vw] sm:max-w-none pointer-events-auto py-0.5">
          <button type="button" onClick={toggleBandPlay} className={`h-8 px-2.5 rounded-xl text-[11px] font-black cursor-pointer border whitespace-nowrap shrink-0 ${isBandPlaying ? 'bg-pink-500 border-pink-300 text-white animate-pulse' : 'bg-slate-900/90 border-white/15 text-pink-300'}`}>🎵</button>
          <button type="button" onClick={() => setSoundMuted((m) => !m)} className="h-8 px-2.5 rounded-xl bg-slate-900/90 border border-white/15 text-white text-[11px] cursor-pointer whitespace-nowrap shrink-0">{soundMuted ? '🔇' : '🔊'}</button>
          <button type="button" onClick={handleExpandWorld} className="h-8 px-2.5 rounded-xl bg-slate-900/90 border border-emerald-400/40 text-emerald-300 text-[11px] font-black cursor-pointer whitespace-nowrap shrink-0">확장</button>
          <button type="button" onClick={() => { const next = camPreset === 'behind' ? 'iso' : camPreset === 'iso' ? 'wide' : 'behind'; setCamPreset(next); camCommandRef.current = { type: next }; }} className="h-8 px-2.5 rounded-xl bg-slate-900/90 border border-sky-400/40 text-sky-300 text-[11px] font-black cursor-pointer whitespace-nowrap shrink-0">{camPreset === 'behind' ? '1인칭뒤' : camPreset === 'iso' ? '쿼터뷰' : '전체뷰'}</button>
          <button type="button" onClick={() => setShowCraftModal(true)} className="h-8 px-2.5 rounded-xl bg-slate-900/90 border border-amber-400/40 text-amber-300 text-[11px] font-black cursor-pointer whitespace-nowrap shrink-0">제작</button>
          <button type="button" onClick={() => setShowBiomeModal(true)} className="h-8 px-2.5 rounded-xl bg-slate-900/90 border border-emerald-400/40 text-emerald-300 text-[11px] font-black cursor-pointer whitespace-nowrap shrink-0">도시·월드</button>
          <button type="button" onClick={() => setTimeOfDay((p) => (p === 'day' ? 'sunset' : p === 'sunset' ? 'night' : 'day'))} className="h-8 px-2.5 rounded-xl bg-slate-900/90 border border-white/15 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0">{timeOfDay === 'day' ? '낮' : timeOfDay === 'sunset' ? '노을' : '밤'}</button>
          <button type="button" onClick={() => setShowFloorModal(true)} className="h-8 px-2.5 rounded-xl bg-emerald-500 text-stone-950 text-[11px] font-black cursor-pointer whitespace-nowrap shrink-0">층이동</button>
        </div>
      </header>

      {/* 우측 줌 버튼 */}
      <div onPointerDown={stopUiEvent} onTouchStart={stopUiEvent} className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5 pointer-events-auto">
        <button type="button" onClick={() => { camCommandRef.current = { type: 'zoom', factor: 0.78 }; }} className="w-9 h-9 rounded-xl bg-slate-900/85 border border-white/20 text-white font-black text-base shadow-lg cursor-pointer">＋</button>
        <button type="button" onClick={() => { camCommandRef.current = { type: 'zoom', factor: 1.28 }; }} className="w-9 h-9 rounded-xl bg-slate-900/85 border border-white/20 text-white font-black text-base shadow-lg cursor-pointer">－</button>
      </div>

      {/* 실시간 CAD 스냅 좌표 · 높이 배지 (조립/설계도 모드) */}
      {(mode === 'build' || mode === 'blueprint' || mode === 'eyedropper') && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-xl bg-slate-950/90 border border-white/15 text-[10.5px] font-mono text-slate-200 flex items-center gap-2.5 shadow-xl pointer-events-none">
          <span className="text-amber-300 font-bold">
            {mode === 'eyedropper'
              ? '스포이드: 브릭 클릭 시 파츠·색상 복사'
              : mode === 'blueprint'
              ? `설계도: ${selectedBlueprint.label}`
              : `${ULTRA_SHAPE_MAP[selectedPartShape]?.partNo || ''} ${ULTRA_SHAPE_MAP[selectedPartShape]?.label || ''}`}
          </span>
          {ghostPos && (
            <span className={isGhostPlacementValid ? 'text-emerald-300' : 'text-rose-400'}>
              X {ghostPos[0].toFixed(2)} · Y {ghostPos[1].toFixed(2)} · Z {ghostPos[2].toFixed(2)}
            </span>
          )}
          <span className="hidden sm:inline text-slate-400">R 회전 · Q/E 높이 · Ctrl+Z/Y</span>
        </div>
      )}

      {/* 2. 하단 프로 레고 스튜디오 독 (28종 실사용 브릭 · 설계도 · 126종 GLB · 아이템 · 농사 · 동물 · 피규어) */}
      <div onPointerDown={stopUiEvent} onPointerMove={stopUiEvent} onTouchStart={stopUiEvent} onTouchMove={stopUiEvent} onWheel={stopUiEvent} className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 w-[96vw] max-w-[780px] flex flex-col gap-1.5 pointer-events-auto">
        <div className="flex items-center justify-center gap-1 flex-wrap">
          <div className="p-1 rounded-2xl bg-slate-950/94 border border-white/15 backdrop-blur-md flex items-center gap-0.5 overflow-x-auto hide-scrollbar touch-pan-x shadow-xl">
            {[
              { id: 'walk', label: '이동(V)' },
              { id: 'build', label: '브릭조립(B)' },
              { id: 'blueprint', label: '설계도(4)' },
              { id: 'eyedropper', label: '스포이드(I)' },
              { id: 'glb', label: '3D에셋(126)' },
              { id: 'prop', label: '아이템(46)' },
              { id: 'farm', label: '농사' },
              { id: 'water', label: '물주기' },
              { id: 'animal', label: '동물(18)' },
              { id: 'npc', label: '피겨(18)' },
              { id: 'break', label: '분해(X)' }
            ].map((m) => (
              <button key={m.id} type="button" onClick={() => { setMode(m.id); if (m.id !== 'build' && m.id !== 'blueprint') setGhostPos(null); }} className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap cursor-pointer shrink-0 transition-colors ${mode === m.id ? (m.id === 'break' ? 'bg-rose-500 text-white' : m.id === 'build' || m.id === 'blueprint' || m.id === 'glb' ? 'bg-amber-400 text-stone-950' : m.id === 'eyedropper' ? 'bg-fuchsia-500 text-white' : m.id === 'water' || m.id === 'walk' ? 'bg-sky-500 text-white' : 'bg-emerald-500 text-stone-950') : 'text-slate-300 hover:text-white'}`}>
                {m.label}
              </button>
            ))}
          </div>

          {(mode === 'build' || mode === 'blueprint' || mode === 'prop' || mode === 'glb' || mode === 'npc') && (
            <button type="button" onClick={() => { setPropRot((r) => (r + Math.PI / 2) % (Math.PI * 2)); playSfx('place', soundMuted); }} className="px-2.5 py-1.5 rounded-xl bg-amber-400 text-stone-950 text-[11px] font-black shadow-lg cursor-pointer whitespace-nowrap">
              회전 {Math.round((propRot * 180) / Math.PI)}°
            </button>
          )}
          {(mode === 'build' || mode === 'blueprint') && (
            <div className="flex items-center bg-slate-950/94 border border-white/15 rounded-xl p-0.5 text-[11px] font-mono">
              <button type="button" onClick={() => setLayerOffset((v) => Number(Math.max(-2, v - LEGO_SPEC.PLATE_H).toFixed(2)))} className="px-2 py-1 rounded-lg text-slate-200 hover:bg-white/10 font-black cursor-pointer" title="높이 1플레이트 내리기 (Q)">-단</button>
              <button type="button" onClick={() => setLayerOffset(0)} className="px-1.5 py-1 text-amber-300 font-bold cursor-pointer" title="높이 초기화">{layerOffset === 0 ? '0단' : `${layerOffset > 0 ? '+' : ''}${Math.round(layerOffset / LEGO_SPEC.PLATE_H)}단`}</button>
              <button type="button" onClick={() => setLayerOffset((v) => Number(Math.min(6, v + LEGO_SPEC.PLATE_H).toFixed(2)))} className="px-2 py-1 rounded-lg text-slate-200 hover:bg-white/10 font-black cursor-pointer" title="높이 1플레이트 올리기 (E)">+단</button>
            </div>
          )}
          {(mode === 'build' || mode === 'blueprint' || mode === 'break') && (
            <div className="flex items-center gap-1">
              <button type="button" disabled={undoStack.length === 0} onClick={handleUndoLego} className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-white/20 text-white disabled:opacity-35 text-[11px] font-black shadow-lg cursor-pointer whitespace-nowrap">
                실행취소 ({undoStack.length})
              </button>
              <button type="button" disabled={redoStack.length === 0} onClick={handleRedoLego} className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-white/20 text-white disabled:opacity-35 text-[11px] font-black shadow-lg cursor-pointer whitespace-nowrap">
                다시실행
              </button>
            </div>
          )}
        </div>

        {/* ★ 126종 블렌더 GLB 선택 바 */}
        {mode === 'glb' && (
          <div className="p-2 rounded-2xl bg-slate-950/94 border border-amber-400/50 backdrop-blur-md space-y-1.5 shadow-2xl">
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x">
              {Object.entries(GLB_CAT_LABELS).map(([catKey, catLabel]) => (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => {
                    setGlbCat(catKey);
                    const list = (glbManifest && glbManifest[catKey]) || [];
                    if (list.length > 0) setSelectedGlbItem(list[0]);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black cursor-pointer shrink-0 ${glbCat === catKey ? 'bg-amber-400 text-stone-950' : 'bg-white/10 text-slate-300'}`}
                >
                  {catLabel}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x">
              {currentGlbList.length === 0 ? (
                <span className="text-[11px] text-slate-400 px-2 py-1">manifest.json 로딩 중...</span>
              ) : (
                currentGlbList.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedGlbItem(item)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer border shrink-0 ${selectedGlbItem?.id === item.id ? 'bg-amber-400 border-white text-stone-950 font-black' : 'bg-white/10 border-white/10 text-white'}`}
                  >
                    {item.label}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {mode === 'blueprint' && (
          <div className="p-2 rounded-2xl bg-slate-950/94 border border-amber-400/50 backdrop-blur-md space-y-1.5 shadow-2xl">
            <div className="flex items-center justify-between px-1 text-[10.5px] text-amber-300 font-bold">
              <span>바닥을 클릭하면 선택한 레고 건축물이 한 번에 정밀 스냅 조립됩니다</span>
              <span className="text-slate-400">총 {legoPieces.length}개 배치됨</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar touch-pan-x">
              {LEGO_BLUEPRINTS.map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => setSelectedBlueprint(bp)}
                  className={`px-3 py-1.5 rounded-xl text-left whitespace-nowrap cursor-pointer border shrink-0 ${selectedBlueprint.id === bp.id ? 'bg-amber-400 border-white text-stone-950' : 'bg-white/10 border-white/10 text-white'}`}
                >
                  <div className="text-[11px] font-black">{bp.label} ({bp.parts.length}pcs)</div>
                  <div className={`text-[9.5px] ${selectedBlueprint.id === bp.id ? 'text-stone-800' : 'text-slate-400'}`}>{bp.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'build' && (
          <div className="p-2 rounded-2xl bg-slate-950/95 border border-amber-400/45 backdrop-blur-md space-y-1.5 shadow-2xl">
            {/* 파츠 카테고리 + 재질 필터 */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x">
                {LEGO_PART_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setPartCatFilter(cat.id)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black whitespace-nowrap cursor-pointer shrink-0 ${partCatFilter === cat.id ? 'bg-amber-400 text-stone-950' : 'bg-white/10 text-slate-300 hover:text-white'}`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-0.5 shrink-0 bg-black/60 p-0.5 rounded-lg border border-white/15 text-[9.5px] font-black">
                {LEGO_FINISH_MODES.map((fn) => (
                  <button
                    key={fn.id}
                    type="button"
                    title={fn.desc}
                    onClick={() => {
                      setSelectedFinish(fn.id);
                      setColorFinishFilter(fn.id === 'solid' ? 'all' : fn.id);
                    }}
                    className={`px-1.5 py-0.5 rounded cursor-pointer whitespace-nowrap ${selectedFinish === fn.id ? 'bg-amber-400 text-stone-950' : 'text-slate-300 hover:text-white'}`}
                  >
                    {fn.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 28종 실사용 브릭 파츠 SVG 카드 */}
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x pb-0.5">
              {filteredLegoShapes.map((sp) => {
                const isSel = selectedPartShape === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setSelectedPartShape(sp.id)}
                    className={`px-2 py-1 rounded-xl flex items-center gap-1.5 whitespace-nowrap cursor-pointer border shrink-0 transition-all ${isSel ? 'bg-amber-400 border-white text-stone-950 font-black shadow' : 'bg-white/8 border-white/10 text-slate-200 hover:bg-white/15'}`}
                  >
                    <LegoPartIconSvg shapeId={sp.id} color={selectedColor} />
                    <div className="text-left leading-tight">
                      <div className="text-[10.5px] font-black">{sp.label}</div>
                      <div className={`text-[8.5px] font-mono ${isSel ? 'text-stone-800' : 'text-slate-400'}`}>#{sp.partNo}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 30종 공식 LEGO ABS / Trans-PC / Pearl 컬러 스와치 */}
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar touch-pan-x py-0.5 px-0.5">
              {filteredLegoColors.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={`${c.label} (${c.finish.toUpperCase()})`}
                  onClick={() => { setSelectedColor(c.hex); if (colorFinishFilter === 'all') setSelectedFinish(c.finish); }}
                  style={{
                    backgroundColor: c.hex,
                    opacity: c.finish === 'trans' ? 0.72 : 1
                  }}
                  className={`w-6 h-6 rounded-full border-2 shrink-0 cursor-pointer transition-transform relative ${selectedColor === c.hex ? 'border-white scale-115 ring-2 ring-amber-400' : 'border-white/30 hover:scale-105'}`}
                >
                  {c.finish === 'trans' && <span className="block w-1.5 h-1.5 rounded-full bg-white/85 mx-auto" />}
                  {c.finish === 'metal' && <span className="block w-2 h-0.5 bg-white/80 mx-auto" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'prop' && (
          <div className="p-2 rounded-2xl bg-slate-950/94 border border-emerald-400/40 backdrop-blur-md space-y-1.5 shadow-2xl">
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x">
              {PROP_CATEGORIES.map((cat) => (
                <button key={cat} type="button" onClick={() => setPropCatFilter(cat)} className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black cursor-pointer shrink-0 ${propCatFilter === cat ? 'bg-emerald-500 text-stone-950' : 'bg-white/10 text-slate-300'}`}>
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x">
              {filteredProps.map((item) => (
                <button key={item.id} type="button" onClick={() => setSelectedProp(item.id)} className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer border shrink-0 ${selectedProp === item.id ? 'bg-emerald-500 border-emerald-300 text-stone-950 font-black' : 'bg-white/10 border-white/10 text-white'}`}>
                  {item.icon} {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'farm' && (
          <div className="p-1.5 rounded-2xl bg-slate-950/94 border border-lime-400/40 flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x shadow-2xl">
            {CROP_CATALOG.map((item) => (
              <button key={item.id} type="button" onClick={() => setSelectedCrop(item.id)} className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer border shrink-0 ${selectedCrop === item.id ? 'bg-lime-400 border-lime-200 text-stone-950 font-black' : 'bg-white/10 border-white/10 text-white'}`}>{item.icon} {item.label}</button>
            ))}
          </div>
        )}

        {mode === 'animal' && (
          <div className="p-1.5 rounded-2xl bg-slate-950/94 border border-amber-400/40 flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x shadow-2xl">
            {ANIMAL_CATALOG.map((item) => (
              <button key={item.id} type="button" onClick={() => setSelectedAnimal(item.id)} className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer border shrink-0 ${selectedAnimal === item.id ? 'bg-amber-400 border-amber-200 text-stone-950 font-black' : 'bg-white/10 border-white/10 text-white'}`}>{item.icon} {item.label}</button>
            ))}
          </div>
        )}

        {mode === 'npc' && (
          <div className="p-1.5 rounded-2xl bg-slate-950/94 border border-amber-400/40 flex items-center gap-1 overflow-x-auto hide-scrollbar touch-pan-x shadow-2xl">
            {NPC_CATALOG.map((item) => (
              <button key={item.id} type="button" onClick={() => setSelectedNpcType(item.id)} className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer border shrink-0 ${selectedNpcType === item.id ? 'bg-amber-500 border-amber-300 text-stone-950 font-black' : 'bg-white/10 border-white/10 text-white'}`}>{item.icon} {item.label}</button>
            ))}
          </div>
        )}
      </div>

      {mode === 'walk' && (
        <>
          <AnalogJoystick joyVecRef={joyVecRef} />
          <button type="button" onPointerDown={(e) => { e.stopPropagation(); jumpReqRef.current = true; }} className="absolute bottom-24 right-4 z-20 px-4 py-3 rounded-2xl bg-amber-400 border border-white/40 text-stone-950 font-black text-xs shadow-xl cursor-pointer active:scale-95 whitespace-nowrap">
            {isSwimming ? '헤엄 점프' : '점프'}
          </button>
        </>
      )}

      {/* 3. 고해상도 스튜디오 PBR 3D 캔버스 */}
      <WebGLRecoveryOverlay status={ctxStatus} onReload={recover} />
      <Canvas
        key={canvasKey}
        shadows="percentage"
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: isNight ? 0.84 : 1.10 }}
      >
        <SafeWebGLContextGuard onContextStatus={setCtxStatus} />
        <color attach="background" args={[bgHex]} />
        <fog attach="fog" args={[bgHex, 36, 98]} />
        {!isNight && <Sky sunPosition={timeOfDay === 'sunset' ? [-20, 4, 15] : [-15, 24, 18]} inclination={0.48} azimuth={0.25} />}

        <PerspectiveCamera makeDefault position={[2, 4.9, 11.2]} fov={44} near={0.1} far={180} />
        <CameraActionBridge controlsRef={controlsRef} playerPosRef={playerPosRef} playerRotRef={playerRotRef} camCommandRef={camCommandRef} />

        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.4} position={[0, 14, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[26, 26, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.7} position={[-14, 8, 12]} rotation={[0, Math.PI / 4, 0]} scale={[18, 12, 1]} color="#FFF7E6" />
          <Lightformer form="rect" intensity={1.3} position={[14, 6, -10]} rotation={[0, -Math.PI / 3, 0]} scale={[18, 12, 1]} color="#E0F2FE" />
        </Environment>

        <ambientLight intensity={isNight ? 0.28 : 0.65} color={isNight ? '#64748B' : '#FFFFFF'} />
        <hemisphereLight args={[isNight ? '#1E293B' : '#FFFDF7', '#94A3B8', isNight ? 0.22 : 0.62]} />
        <directionalLight
          position={[-14, 26, 16]}
          intensity={isNight ? 0.25 : 1.65}
          color={timeOfDay === 'sunset' ? '#F59E0B' : '#FFF9ED'}
          castShadow
          shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]}
          shadow-camera-left={-28}
          shadow-camera-right={28}
          shadow-camera-top={28}
          shadow-camera-bottom={-28}
          shadow-bias={-0.0005}
        />

        <AmbientWorldDetails biome={world.biome} isNight={isNight} />
        <LegoDioramaBaseBorder radius={worldRadius} />

        <VoxelWorldMesh
          blockMap={world.blocks}
          mode={mode}
          layerOffset={layerOffset}
          isInsideChapel={isInsideChapel}
          selectedProp={selectedProp}
          selectedGlbItem={selectedGlbItem}
          selectedCrop={selectedCrop}
          selectedAnimal={selectedAnimal}
          selectedNpcType={selectedNpcType}
          propRot={propRot}
          onHoverBuildPos={setGhostPos}
          onAddLegoPiece={handleAddLegoPiece}
          onPlaceBlueprint={handlePlaceBlueprint}
          onMineBlock={handleMineBlock}
          onAddProp={handleAddProp}
          onAddGlbProp={handleAddGlbProp}
          onPlantCrop={handlePlantCrop}
          onWaterSoil={handleWaterSoil}
          onAddAnimal={handleAddAnimal}
          onAddNpc={handleAddNpc}
          onWalkTo={(x, z) => setWalkTarget([x, z])}
        />

        <LegoWorldStuds blockMap={world.blocks} />
        {worldTrees.map((tr) => <SlopedLegoTree3D key={tr.id} tree={tr} />)}

        {legoPieces.map((piece) => (
          <AuthenticLegoBrick3D
            key={piece.id}
            part={piece}
            mode={mode}
            selectedShape={selectedPartShape}
            propRot={propRot}
            layerOffset={layerOffset}
            onHoverSnap={setGhostPos}
            onClickPiece={handleAddLegoPiece}
            onPickEyedropper={handlePickEyedropper}
            onRemove={handleRemoveLegoPiece}
          />
        ))}

        {mode === 'build' && ghostPos && (
          <>
            <LegoBuildSnapGrid position={ghostPos} rotationY={propRot} isValid={isGhostPlacementValid} />
            <AuthenticLegoBrick3D
              part={{ shape: selectedPartShape, color: selectedColor, finish: selectedFinish, x: ghostPos[0], y: ghostPos[1], z: ghostPos[2], rot: propRot }}
              isGhost={true}
              isGhostValid={isGhostPlacementValid}
            />
          </>
        )}

        {mode === 'blueprint' && ghostPos && selectedBlueprint && (
          <group>
            <LegoBuildSnapGrid position={ghostPos} rotationY={propRot} isValid={true} />
            {selectedBlueprint.parts.map((pt, idx) => {
              const cosR = Math.cos(propRot);
              const sinR = Math.sin(propRot);
              const rx = pt.dx * cosR + pt.dz * sinR;
              const rz = -pt.dx * sinR + pt.dz * cosR;
              return (
                <AuthenticLegoBrick3D
                  key={`bp_ghost_${idx}`}
                  part={{
                    shape: pt.shape,
                    color: pt.color,
                    finish: pt.finish || null,
                    x: Math.round((ghostPos[0] + rx) * 4) / 4,
                    y: Number((ghostPos[1] + pt.dy).toFixed(2)),
                    z: Math.round((ghostPos[2] + rz) * 4) / 4,
                    rot: ((pt.rot || 0) + propRot) % (Math.PI * 2)
                  }}
                  isGhost={true}
                  isGhostValid={true}
                />
              );
            })}
          </group>
        )}

        <BrickBurstParticles bursts={bursts} />
        <WaterRippleRing playerPosRef={playerPosRef} isSwimming={isSwimming} />

        {(world.props || []).map((p) => <WorldProp3D key={p.id} prop={p} propsList={world.props || []} mode={mode} isNight={isNight} onToggleDoor={handleToggleDoor} onRemoveProp={handleRemoveProp} />)}
        {(world.crops || []).map((c) => <GrowingCrop3D key={c.id} crop={c} mode={mode} onWaterCrop={handleWaterCrop} onHarvest={handleHarvestCrop} onRemove={handleRemoveCrop} />)}
        {(world.animals || []).map((a) => <RoamingAnimal3D key={a.id} animal={a} blockMap={world.blocks} legoPieces={legoPieces} propsList={world.props || []} biome={world.biome} mode={mode} onPet={handlePetAnimal} onRemove={handleRemoveAnimal} />)}
        {(world.fish || []).map((f) => <SwimmingFish3D key={f.id} fish={f} />)}
        <WaterEcosystem3D blockMap={world.blocks} />
        {(world.chests || []).map((ch) => <TreasureChest3D key={ch.id} chest={ch} opened={Boolean(meta.openedChests[ch.id])} onOpen={handleOpenChest} />)}
        {(world.npcs || []).map((n) => <AutonomousNpcAvatar key={n.id} npc={n} blockMap={world.blocks} legoPieces={legoPieces} propsList={world.props || []} biome={world.biome} mode={mode} isBandPlaying={isBandPlaying} onSelectNpc={setSelectedNpcDialog} onRemoveNpc={handleRemoveNpc} />)}

        <PlayerRig
          blockMap={world.blocks}
          propsList={world.props || []}
          legoPieces={legoPieces}
          trees={worldTrees}
          biome={world.biome}
          worldRadius={worldRadius}
          walkTarget={walkTarget}
          clearWalkTarget={() => setWalkTarget(null)}
          joyVecRef={joyVecRef}
          jumpReqRef={jumpReqRef}
          playerPosRef={playerPosRef}
          playerRotRef={playerRotRef}
          playerName={playerName}
          avatarConfig={avatarConfig}
          controlsRef={controlsRef}
          soundMuted={soundMuted}
          onSwimChange={setIsSwimming}
          onWaterSplash={handleWaterSplash}
          onInsideChapelChange={setIsInsideChapel}
          onSyncPos={handleSyncPos}
        />

        {remotePeers.map((peer) => (
          <RemotePeer7F key={peer.clientId} peer={peer} />
        ))}
        <OrbitControls ref={controlsRef} target={[2, 1.4, 5]} enableRotate={true} enablePan={true} enableZoom={true} enableDamping={true} dampingFactor={0.08} minDistance={2.5} maxDistance={52} maxPolarAngle={Math.PI / 2.05} />
      </Canvas>

      {/* 제작대 · 퀘스트 · 4대 바이옴 · NPC · 층 이동 모달 */}
      {showCraftModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowCraftModal(false)}>
          <div className="w-full max-w-md bg-[#111827] border border-amber-400/40 text-white rounded-3xl p-5 space-y-3 shadow-2xl max-h-[84vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div><span className="text-[10.5px] font-bold text-amber-400 block">LEGO 시티·빌리지 제작대</span><h3 className="text-base font-black">재료 조합 & 아이템 제작</h3></div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setCreativeMode((v) => !v)} className="px-2 py-1 rounded-lg bg-white/10 text-[10.5px] font-bold text-emerald-300 cursor-pointer">{creativeMode ? '자유모드 ON' : '채집모드 ON'}</button>
                <button type="button" onClick={() => setShowCraftModal(false)} className="text-xs text-zinc-400 cursor-pointer">✕</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 p-2.5 rounded-2xl bg-white/5 border border-white/10">
              {Object.entries(MATERIAL_META).map(([k, m]) => (
                <span key={k} className="px-2 py-1 rounded-lg bg-slate-900 text-[11px] font-bold">{m.icon} {m.label} <b className="text-amber-300">{meta.materials[k] || 0}</b></span>
              ))}
            </div>
            <div className="space-y-1.5 overflow-y-auto pr-1 flex-1 hide-scrollbar">
              {PROP_CATALOG.map((item) => {
                const entries = Object.entries(item.recipe || {});
                const ok = entries.every(([m, n]) => (meta.materials[m] || 0) >= n);
                return (
                  <div key={item.id} className="p-2.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black">{item.icon} {item.label} <span className="text-emerald-400 text-[10.5px]">(보유 {meta.props[item.id] || 0})</span></div>
                      <div className="text-[10.5px] text-zinc-400">{entries.map(([m, n]) => `${MATERIAL_META[m]?.icon || ''}${MATERIAL_META[m]?.label || m}×${n}`).join(' + ')}</div>
                    </div>
                    <button type="button" onClick={() => handleCraftItem(item)} disabled={!ok} className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer ${ok ? 'bg-amber-500 text-stone-950' : 'bg-white/10 text-zinc-500'}`}>제작</button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showQuestModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowQuestModal(false)}>
          <div className="w-full max-w-md bg-[#111827] border border-amber-400/40 text-white rounded-3xl p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div><span className="text-[10.5px] font-bold text-amber-400 block">LEGO 좋은나무 브릭월드 성장</span><h3 className="text-base font-black">월드 Lv.{villageLevel} · ❤️ {meta.hearts}</h3></div>
              <button type="button" onClick={() => setShowQuestModal(false)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <div className="space-y-2">
              {VILLAGE_QUESTS.map((q) => {
                const done = Boolean(meta.quests[q.id]);
                return (
                  <div key={q.id} className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${done ? 'bg-emerald-950/50 border-emerald-500/40' : 'bg-white/5 border-white/10'}`}>
                    <div><div className={`text-xs font-bold ${done ? 'text-emerald-300 line-through' : 'text-white'}`}>{q.title}</div><div className="text-[11px] text-zinc-400">{q.desc}</div></div>
                    <span className={`px-2.5 py-1 rounded-xl text-[11px] font-black shrink-0 ${done ? 'bg-emerald-500 text-stone-950' : 'bg-amber-500/20 text-amber-300'}`}>{done ? '완료 ✓' : `❤️+${q.reward}`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showBiomeModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowBiomeModal(false)}>
          <div className="w-full max-w-sm bg-[#111827] border border-emerald-400/40 text-white rounded-3xl p-5 space-y-2.5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5"><span className="text-sm font-black">레고 도시 & 마을 바이옴 탐험</span><button type="button" onClick={() => setShowBiomeModal(false)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button></div>
            {[
              { id: 'city', label: '🏙️ 레고 메트로 시티 & 중앙공원', desc: '아스팔트 도로 · 횡단보도 · 타운하우스 · 소방서 · 버스 · 분수광장' },
              { id: 'meadow', label: '🏡 레고 초원 마을 & 사파리', desc: '풍차 · 아치형 다리 · 놀이터 · 13종 동물(코끼리·기린·판다·티렉스)' },
              { id: 'desert', label: '🏜️ 레고 사막 오아시스', desc: '야자수 · 사자 · 기린 · 악어 · 호랑이 · 지하 광맥' },
              { id: 'snow', label: '❄️ 레고 설원 얼음호수', desc: '눈 쌓인 전나무 · 펭귄 · 북극곰 · 하얀 설원 예배당' }
            ].map((b) => (
              <button key={b.id} type="button" onClick={() => handleSwitchBiome(b.id)} className={`w-full p-3 rounded-2xl border text-left cursor-pointer ${world.biome === b.id ? 'bg-emerald-500/20 border-emerald-400' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}>
                <div className="text-xs font-black">{b.label}</div><div className="text-[11px] text-zinc-400">{b.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedNpcDialog && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-4" onClick={() => setSelectedNpcDialog(null)}>
          <div className="w-full max-w-sm bg-[#111827] border border-amber-400/40 text-white rounded-3xl p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div><span className="text-[10.5px] font-bold text-amber-400 block">{selectedNpcDialog.role}</span><h3 className="text-base font-black">{selectedNpcDialog.icon} {selectedNpcDialog.label}</h3></div>
              <button type="button" onClick={() => setSelectedNpcDialog(null)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button>
            </div>
            <p className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-xs leading-relaxed text-amber-100">"{selectedNpcDialog.msg}"</p>
          </div>
        </div>
      )}

      {showFloorModal && onChangeFloor && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowFloorModal(false)}>
          <div className="w-full max-w-xs bg-[#111827] border border-white/20 text-white rounded-3xl p-5 space-y-2 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-white/10"><span className="text-sm font-black">좋은나무교회 층 이동</span><button type="button" onClick={() => setShowFloorModal(false)} className="text-xs text-zinc-400 cursor-pointer">✕ 닫기</button></div>
            {[
              { fl: '1F', label: '1F LEGO 메인 로비' }, { fl: '2F', label: '2F LEGO 북카페 · 목양실 · 사무실' },
              { fl: '3F', label: '3F LEGO 대예배당 본당' }, { fl: '4F', label: '4F LEGO 영유아 예배실' },
              { fl: '5F', label: '5F LEGO 소예배 · 찬양홀 · 식당' }, { fl: '6F', label: '6F 다음세대 교육관' },
              { fl: '7F', label: '7F LEGO 시티 & 브릭월드 (현재)' }
            ].map((item) => (
              <button key={item.fl} type="button" onClick={() => { setShowFloorModal(false); onChangeFloor(item.fl); }} className="w-full p-2.5 rounded-xl bg-white/10 hover:bg-emerald-600 text-left text-xs font-black flex justify-between cursor-pointer">
                <span>{item.label}</span><span>이동 ➔</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}