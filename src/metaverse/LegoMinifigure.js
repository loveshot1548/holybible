// src/metaverse/LegoMinifigure.js
// True Authentic LEGO Minifigure (Separated M/F Hair · Chunky Extruded C-Claw Hands · Zero-Clip X-Axis Arms · Pleated Skirt + Shoes)
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { dampAngleY, getAbsMicroRoughnessTexture } from './LegoBrickCore';
import { LegoSantaHat } from './LegoChristmasPack';

// =====================================================================
// 1. 성별 완전 분리 헤어 카탈로그 (Avatar Studio 공용 export)
// =====================================================================
export const MALE_HAIR_STYLES = [
  { id: 'm_classic', label: '가르마' },
  { id: 'm_crop', label: '숏컷' },
  { id: 'm_slick', label: '포마드' },
  { id: 'm_natural', label: '볼륨컷' }
];

export const FEMALE_HAIR_STYLES = [
  { id: 'f_bob', label: 'C컬단발' },
  { id: 'f_long', label: '긴생머리' },
  { id: 'f_ponytail', label: '포니테일' },
  { id: 'f_bun', label: '올림머리' }
];

// 기존 저장 데이터/NPC 호환성 매핑
export function normalizeHairStyleByGender(style, isFemale) {
  if (isFemale) {
    if (['f_bob', 'f_long', 'f_ponytail', 'f_bun'].includes(style)) return style;
    if (style === 'long_wave') return 'f_long';
    if (style === 'bun') return 'f_bun';
    if (style === 'ponytail') return 'f_ponytail';
    return 'f_bob';
  }
  if (['m_classic', 'm_crop', 'm_slick', 'm_natural'].includes(style)) return style;
  if (style === 'short') return 'm_crop';
  if (style === 'parted') return 'm_classic';
  return 'm_classic';
}

// =====================================================================
// 2. 정품 레고 공용 GPU 싱글톤 지오메트리 (머리 · 사다리꼴 몸통 · 두툼한 C-클로우 손 · 주름 스커트)
// =====================================================================
const LEGO_HEAD_GEO = (() => {
  const pts = [
    new THREE.Vector2(0.001, -0.125),
    new THREE.Vector2(0.112, -0.125),
    new THREE.Vector2(0.146, -0.114),
    new THREE.Vector2(0.162, -0.088),
    new THREE.Vector2(0.164, 0.088),
    new THREE.Vector2(0.146, 0.114),
    new THREE.Vector2(0.112, 0.125),
    new THREE.Vector2(0.084, 0.125),
    new THREE.Vector2(0.084, 0.178),
    new THREE.Vector2(0.076, 0.186),
    new THREE.Vector2(0.001, 0.186)
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
})();

const LEGO_TORSO_GEO = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.148, 0.0);
  shape.lineTo(0.148, 0.0);
  shape.lineTo(0.114, 0.305);
  shape.lineTo(-0.114, 0.305);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.136,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.022,
    bevelThickness: 0.022
  });
  geo.translate(0, 0, -0.068);
  geo.computeVertexNormals();
  return geo;
})();

// 정품 레고 C-클로우 손 (얇은 와이어 제거 -> 두툼한 평면 측면 + 정품 말굽형 압출)
const LEGO_HAND_GEO = (() => {
  const outerR = 0.056;
  const innerR = 0.029;
  const startA = -0.30 * Math.PI; // 하단 우측 집게 끝
  const endA = 1.30 * Math.PI;    // 상단 넘어 하단 좌측 집게 끝 (아래가 열려있는 정품 C형)
  const shape = new THREE.Shape();

  const midR = (outerR + innerR) / 2;
  const tipR = (outerR - innerR) / 2;

  shape.absarc(0, 0, outerR, startA, endA, false);
  // 좌측 둥근 집게 끝단
  shape.absarc(
    Math.cos(endA) * midR,
    Math.sin(endA) * midR,
    tipR,
    endA,
    endA + Math.PI,
    false
  );
  shape.absarc(0, 0, innerR, endA, startA, true);
  // 우측 둥근 집게 끝단
  shape.absarc(
    Math.cos(startA) * midR,
    Math.sin(startA) * midR,
    tipR,
    startA + Math.PI,
    startA + Math.PI * 2,
    false
  );
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.006,
    bevelThickness: 0.006
  });
  geo.translate(0, 0, -0.026);
  geo.computeVertexNormals();
  return geo;
})();

// 여성 전용 플레어 A라인 스커트 (통짜 사각 벽돌 제거 -> 허리~무릎 우아한 곡선 플레어)
const LEGO_FLARED_SKIRT_GEO = (() => {
  const geo = new THREE.CylinderGeometry(0.148, 0.198, 0.18, 24, 1, false);
  geo.scale(1.06, 1.0, 0.68);
  geo.computeVertexNormals();
  return geo;
})();

function makeMoldedLegoArmGeo(dir = 1) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(dir * 0.016, -0.068, -0.004),
    new THREE.Vector3(dir * 0.024, -0.132, 0.014),
    new THREE.Vector3(dir * 0.022, -0.195, 0.044),
    new THREE.Vector3(dir * 0.018, -0.236, 0.062)
  ]);
  const geo = new THREE.TubeGeometry(curve, 18, 0.043, 14, false);
  geo.computeVertexNormals();
  return geo;
}
const LEGO_ARM_LEFT_GEO = makeMoldedLegoArmGeo(-1);
const LEGO_ARM_RIGHT_GEO = makeMoldedLegoArmGeo(1);

// =====================================================================
// 3. 고해상도 캔버스 텍스처 (얼굴 · 의상 · 말풍선)
// =====================================================================
function createCanvasTex(drawFn, width = 512, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeLegoFaceTexture({ isFemale = false, expression = 'normal', hasSunglasses = false }) {
  return createCanvasTex((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    const lx = w * 0.35;
    const rx = w * 0.65;
    const ey = h * 0.46;

    // 눈썹
    ctx.strokeStyle = '#18181B';
    ctx.lineCap = 'round';
    ctx.lineWidth = isFemale ? 7 : 10;
    ctx.beginPath();
    ctx.moveTo(lx - 24, ey - 32);
    ctx.quadraticCurveTo(lx, ey - 42, lx + 22, ey - 32);
    ctx.moveTo(rx - 22, ey - 32);
    ctx.quadraticCurveTo(rx, ey - 42, rx + 24, ey - 32);
    ctx.stroke();

    if (hasSunglasses) {
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.roundRect(lx - 48, ey - 26, 96, 54, 15);
      ctx.roundRect(rx - 48, ey - 26, 96, 54, 15);
      ctx.fill();
      ctx.fillRect(lx + 42, ey - 8, rx - lx - 84, 12);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx - 26, ey + 14);
      ctx.lineTo(lx + 6, ey - 14);
      ctx.moveTo(rx - 26, ey + 14);
      ctx.lineTo(rx + 6, ey - 14);
      ctx.stroke();
    } else if (expression === 'pray') {
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(lx, ey - 2, 20, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey - 2, 20, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (expression === 'happy') {
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(lx, ey + 10, 20, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 10, 20, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      [lx, rx].forEach((cx, i) => {
        ctx.fillStyle = '#18181B';
        ctx.beginPath();
        ctx.ellipse(cx, ey, 16, 20, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx - 5, ey - 6, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 5, ey + 6, 2.8, 0, Math.PI * 2);
        ctx.fill();

        if (isFemale) {
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 5.5;
          const dir = i === 0 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(cx + dir * 13, ey - 8);
          ctx.lineTo(cx + dir * 26, ey - 16);
          ctx.moveTo(cx + dir * 14, ey - 1);
          ctx.lineTo(cx + dir * 25, ey - 4);
          ctx.stroke();
        }
      });
    }

    if (isFemale || expression === 'happy') {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.32)';
      ctx.beginPath();
      ctx.ellipse(lx - 24, ey + 32, 17, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(rx + 24, ey + 32, 17, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const my = h * 0.73;
    if (expression === 'happy' || expression === 'talk') {
      ctx.fillStyle = '#7F1D1D';
      ctx.beginPath();
      ctx.arc(w / 2, my - 8, 28, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(w / 2 - 20, my - 8, 40, 8);
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(w / 2, my - 8, 28, 0, Math.PI);
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w / 2 - 30, my - 4);
      ctx.quadraticCurveTo(w / 2, my + 16, w / 2 + 30, my - 4);
      ctx.stroke();
    }
  }, 512, 256);
}

function makeLegoTorsoPrintTexture({ shirtColor = '#0055BF', isFemale = false }) {
  return createCanvasTex((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    // 셔츠 카라
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(w * 0.34, 0);
    ctx.lineTo(w * 0.50, h * 0.25);
    ctx.lineTo(w * 0.66, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w * 0.29, 0);
    ctx.lineTo(w * 0.44, h * 0.27);
    ctx.lineTo(w * 0.50, h * 0.19);
    ctx.lineTo(w * 0.56, h * 0.27);
    ctx.lineTo(w * 0.71, 0);
    ctx.stroke();

    if (isFemale) {
      // 여성 블라우스·가디건 핏 & 진주 포인트
      ctx.fillStyle = '#FEF3C7';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(w * 0.5 + i * 22, h * 0.21 + Math.abs(i) * -4, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.34);
      ctx.quadraticCurveTo(w * 0.24, h * 0.68, w * 0.14, h * 0.96);
      ctx.moveTo(w * 0.84, h * 0.34);
      ctx.quadraticCurveTo(w * 0.76, h * 0.68, w * 0.86, h * 0.96);
      ctx.stroke();
    } else {
      const isDarkShirt = shirtColor.toLowerCase() === '#1e293b' || shirtColor.toLowerCase() === '#1e3a8a';
      ctx.fillStyle = isDarkShirt ? '#E11D48' : '#1E293B';
      ctx.beginPath();
      ctx.moveTo(w * 0.46, h * 0.15);
      ctx.lineTo(w * 0.54, h * 0.15);
      ctx.lineTo(w * 0.555, h * 0.66);
      ctx.lineTo(w * 0.50, h * 0.76);
      ctx.lineTo(w * 0.445, h * 0.66);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.30)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.50, h * 0.76);
      ctx.lineTo(w * 0.50, h);
      ctx.stroke();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.36, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.20)';
    ctx.fillRect(w * 0.08, h * 0.91, w * 0.84, h * 0.07);
  }, 256, 256);
}

function wrapKoreanSpeechText(text, maxCharsPerLine = 19) {
  if (!text) return [];
  const words = text.split(' ');
  const lines = [];
  let current = '';
  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxCharsPerLine) {
      if (current) lines.push(current);
      if (word.length > maxCharsPerLine) {
        lines.push(word.slice(0, maxCharsPerLine));
        current = word.slice(maxCharsPerLine);
      } else {
        current = word;
      }
    } else {
      current = candidate;
    }
  });
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

// =====================================================================
// 4. 성별 완전 분리 성형 레고 헤어 (앞머리 뿔/돌기 전면 제거 · 스터드 완전 커버)
// =====================================================================
export function LegoHairPiece({ style = 'm_classic', gender = 'male', isSkirt = false, hairColor = '#27272A' }) {
  const isFemale = gender === 'female' || isSkirt;
  const resolved = normalizeHairStyleByGender(style, isFemale);

  // 무광에 가까운 세미매트 레고 헤어 질감 (과한 광택 반사 방지)
  const hairMat = {
    color: hairColor,
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.32,
    clearcoatRoughness: 0.28
  };

  // 머리 윗부분 스터드(y=0.186)까지 틈 없이 감싸는 기본 크라운 쉘
  const crownCap = (
    <mesh position={[0, 0.095, -0.01]} scale={[1.0, 0.72, 1.02]} castShadow>
      <sphereGeometry args={[0.182, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
      <meshPhysicalMaterial {...hairMat} />
    </mesh>
  );

  // 뒤통수 깔끔한 네이프 커버
  const backShell = (
    <mesh position={[0, 0.015, -0.02]} rotation={[0, Math.PI, 0]} castShadow>
      <cylinderGeometry args={[0.178, 0.172, 0.16, 20, 1, false, -Math.PI * 0.44, Math.PI * 0.88]} />
      <meshPhysicalMaterial {...hairMat} />
    </mesh>
  );

  // ==================== 남성 전용 헤어 4종 ====================
  if (resolved === 'm_classic') {
    // 1. 클래식 가르마 (매끈한 비대칭 사이드 파트, 뿔 없음)
    return (
      <group>
        {crownCap}
        {backShell}
        {/* 왼쪽에서 오른쪽으로 자연스럽게 빗어 넘긴 윗볼륨 */}
        <mesh position={[-0.032, 0.155, 0.02]} rotation={[0.06, 0, 0.14]} scale={[1.12, 0.46, 0.98]} castShadow>
          <sphereGeometry args={[0.142, 20, 14]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0.075, 0.142, 0.015]} rotation={[0.04, 0, -0.18]} scale={[0.78, 0.40, 0.94]} castShadow>
          <sphereGeometry args={[0.115, 16, 12]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 단정한 구레나룻 */}
        <RoundedBox args={[0.028, 0.11, 0.075]} position={[-0.162, 0.035, 0.005]} radius={0.01} castShadow>
          <meshPhysicalMaterial {...hairMat} />
        </RoundedBox>
        <RoundedBox args={[0.028, 0.11, 0.075]} position={[0.162, 0.035, 0.005]} radius={0.01} castShadow>
          <meshPhysicalMaterial {...hairMat} />
        </RoundedBox>
      </group>
    );
  }

  if (resolved === 'm_crop') {
    // 2. 단정 숏컷 (군더더기 없는 클래식 레고 숏컷)
    return (
      <group>
        {crownCap}
        {backShell}
        {/* 이마 라인을 일자로 정리하는 매끈한 앞밴드 (돌출 0) */}
        <mesh position={[0, 0.095, 0.004]} castShadow>
          <cylinderGeometry args={[0.175, 0.172, 0.046, 24, 1, false, -0.78, 1.56]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <RoundedBox args={[0.024, 0.085, 0.068]} position={[-0.162, 0.045, 0.0]} radius={0.009}>
          <meshPhysicalMaterial {...hairMat} />
        </RoundedBox>
        <RoundedBox args={[0.024, 0.085, 0.068]} position={[0.162, 0.045, 0.0]} radius={0.009}>
          <meshPhysicalMaterial {...hairMat} />
        </RoundedBox>
      </group>
    );
  }

  if (resolved === 'm_slick') {
    // 3. 포마드 올백 (뒤로 깔끔하게 넘긴 스타일)
    return (
      <group>
        {crownCap}
        {backShell}
        <mesh position={[0, 0.168, -0.015]} rotation={[-0.18, 0, 0]} scale={[0.96, 0.48, 1.12]} castShadow>
          <sphereGeometry args={[0.155, 20, 14]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <RoundedBox args={[0.026, 0.10, 0.07]} position={[-0.162, 0.04, -0.005]} radius={0.01}>
          <meshPhysicalMaterial {...hairMat} />
        </RoundedBox>
        <RoundedBox args={[0.026, 0.10, 0.07]} position={[0.162, 0.04, -0.005]} radius={0.01}>
          <meshPhysicalMaterial {...hairMat} />
        </RoundedBox>
      </group>
    );
  }

  if (resolved === 'm_natural') {
    // 4. 내추럴 볼륨컷 (부드러운 댄디 스타일)
    return (
      <group>
        {crownCap}
        {backShell}
        <mesh position={[0, 0.145, 0.015]} scale={[1.05, 0.56, 1.06]} castShadow>
          <sphereGeometry args={[0.175, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0, 0.088, 0.008]} castShadow>
          <cylinderGeometry args={[0.179, 0.176, 0.056, 24, 1, false, -0.95, 1.9]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
      </group>
    );
  }

  // ==================== 여성 전용 헤어 4종 ====================
  if (resolved === 'f_bob') {
    // 1. 여성 C컬 단발 (턱선까지 부드럽게 안으로 감싸는 실루엣)
    return (
      <group>
        <mesh position={[0, 0.10, -0.008]} scale={[1.04, 0.78, 1.05]} castShadow>
          <sphereGeometry args={[0.184, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 좌우 부드러운 C컬 사이드 커튼 */}
        <mesh position={[-0.162, -0.025, 0.005]} rotation={[0, 0, 0.08]} scale={[0.42, 1.0, 0.85]} castShadow>
          <cylinderGeometry args={[0.115, 0.098, 0.25, 16]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0.162, -0.025, 0.005]} rotation={[0, 0, -0.08]} scale={[0.42, 1.0, 0.85]} castShadow>
          <cylinderGeometry args={[0.115, 0.098, 0.25, 16]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 뒷머리 둥근 단발 커튼 */}
        <mesh position={[0, -0.025, -0.025]} rotation={[0, Math.PI, 0]} castShadow>
          <cylinderGeometry args={[0.186, 0.172, 0.255, 22, 1, false, -Math.PI * 0.48, Math.PI * 0.96]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 자연스러운 사이드 뱅 (이마에 밀착, 돌기 없음) */}
        <mesh position={[0, 0.092, 0.006]} castShadow>
          <cylinderGeometry args={[0.180, 0.178, 0.052, 24, 1, false, -0.92, 1.84]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
      </group>
    );
  }

  if (resolved === 'f_long') {
    // 2. 여성 긴 생머리 (어깨 아래 등 뒤까지 우아하게 흐르는 롱헤어)
    return (
      <group>
        <mesh position={[0, 0.10, -0.01]} scale={[1.04, 0.78, 1.05]} castShadow>
          <sphereGeometry args={[0.184, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 좌우 긴 페이스 프레이밍 헤어 */}
        <mesh position={[-0.164, -0.095, -0.005]} rotation={[0.04, 0, 0.05]} scale={[0.40, 1.0, 0.82]} castShadow>
          <cylinderGeometry args={[0.115, 0.095, 0.39, 16]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0.164, -0.095, -0.005]} rotation={[0.04, 0, -0.05]} scale={[0.40, 1.0, 0.82]} castShadow>
          <cylinderGeometry args={[0.115, 0.095, 0.39, 16]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 등 뒤로 길게 내려오는 롱헤어 커튼 */}
        <mesh position={[0, -0.115, -0.142]} rotation={[-0.08, 0, 0]} scale={[1.05, 1.0, 0.42]} castShadow>
          <cylinderGeometry args={[0.168, 0.182, 0.42, 18]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0, 0.094, 0.005]} castShadow>
          <cylinderGeometry args={[0.178, 0.176, 0.042, 24, 1, false, -0.82, 1.64]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
      </group>
    );
  }

  if (resolved === 'f_ponytail') {
    // 3. 여성 포니테일 (깔끔한 올림 + 뒤로 흐르는 묶음머리 + 헤어끈)
    return (
      <group>
        {crownCap}
        {backShell}
        {/* 헤어끈 리본 링 */}
        <mesh position={[0, 0.085, -0.185]} rotation={[0.42, 0, 0]} castShadow>
          <torusGeometry args={[0.046, 0.015, 10, 18]} />
          <meshPhysicalMaterial color="#F472B6" roughness={0.2} clearcoat={0.85} />
        </mesh>
        {/* 포니테일 묶음 (자연스러운 S곡선) */}
        <mesh position={[0, 0.045, -0.225]} rotation={[-0.55, 0, 0]} scale={[0.85, 1.0, 0.85]} castShadow>
          <sphereGeometry args={[0.068, 14, 12]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0, -0.075, -0.248]} rotation={[-0.12, 0, 0]} castShadow>
          <coneGeometry args={[0.066, 0.24, 14]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
      </group>
    );
  }

  // 4. 여성 올림머리 (f_bun: 깔끔한 업두 번 + 리본 링)
  return (
    <group>
      {crownCap}
      {backShell}
      <mesh position={[0, 0.225, -0.075]} scale={[1.05, 0.92, 1.0]} castShadow>
        <sphereGeometry args={[0.095, 18, 14]} />
        <meshPhysicalMaterial {...hairMat} />
      </mesh>
      <mesh position={[0, 0.172, -0.062]} rotation={[0.38, 0, 0]}>
        <torusGeometry args={[0.072, 0.015, 10, 18]} />
        <meshPhysicalMaterial color="#F472B6" roughness={0.2} clearcoat={0.85} />
      </mesh>
    </group>
  );
}

// =====================================================================
// 5. 정품 성형 레고 미니피규어 (팔 관통 0% · 정품 C-클로우 손 · 플레어 스커트 + 슈즈)
// =====================================================================
export default function LegoMinifigure({
  position = [0, 0, 0],
  targetPosition = null,
  patrolZ = null,
  rotationY = 0,
  isWalking = false,
  isSeated = false,
  isSwimming = false,
  gender = 'male',
  hairStyle = 'm_classic',
  isSkirt = false,
  autoWave = false,
  hasSunglasses = false,
  santaHat = false,
  festiveScarf = false,
  emote = null,
  shirtColor = '#FACC15',
  pantsColor = '#2563EB',
  hairColor = '#27272A',
  nameTagTexture = null,
  speechBubbleText = null,
  onClick = null,
  seedOffset = 0,
  autoRotatePreview = false
}) {
  const outerGroupRef = useRef();
  const rootRef = useRef();
  const headGroupRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();

  const isFemale = gender === 'female' || isSkirt;
  const patrolState = useRef({ z: position[2], dir: 1, pauseTimer: 0 });
  const walkBlendRef = useRef(0);
  const walkPhaseRef = useRef(seedOffset * 1.7);
  const legoYellow = '#F5CD2F';
  const shoeColor = isSkirt ? '#1E293B' : '#18181B';

  const isPraying = emote === 'pray';
  const isHappy = emote === 'dance' || emote === 'praise' || emote === 'heart';
  const isTalking = Boolean(speechBubbleText);
  const faceExpression = isPraying ? 'pray' : isHappy ? 'happy' : isTalking ? 'talk' : 'normal';

  const faceTex = useMemo(() => {
    const key = `f_${isFemale}_${faceExpression}_${hasSunglasses}`;
    if (!window.__LEGO_FACE_CACHE__) window.__LEGO_FACE_CACHE__ = new Map();
    if (!window.__LEGO_FACE_CACHE__.has(key)) {
      window.__LEGO_FACE_CACHE__.set(key, makeLegoFaceTexture({ isFemale, expression: faceExpression, hasSunglasses }));
    }
    return window.__LEGO_FACE_CACHE__.get(key);
  }, [isFemale, faceExpression, hasSunglasses]);

  const torsoPrintTex = useMemo(() => {
    const key = `t_${shirtColor}_${isFemale}`;
    if (!window.__LEGO_TORSO_CACHE__) window.__LEGO_TORSO_CACHE__ = new Map();
    if (!window.__LEGO_TORSO_CACHE__.has(key)) {
      window.__LEGO_TORSO_CACHE__.set(key, makeLegoTorsoPrintTexture({ shirtColor, isFemale }));
    }
    return window.__LEGO_TORSO_CACHE__.get(key);
  }, [shirtColor, isFemale]);

  // faceTex / torsoPrintTex are globally cached singletons (window.__LEGO_*_CACHE__) -> never dispose per-instance!

  const bubbleData = useMemo(() => {
    if (!speechBubbleText) return null;
    const colonIdx = speechBubbleText.indexOf(':');
    const speakerName = colonIdx > -1 ? speechBubbleText.slice(0, colonIdx).trim() : '';
    const bodyText = colonIdx > -1 ? speechBubbleText.slice(colonIdx + 1).trim() : speechBubbleText;
    const wrappedLines = wrapKoreanSpeechText(bodyText, 19);

    const tex = createCanvasTex((ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
      ctx.beginPath(); ctx.roundRect(14, 10, w - 28, h - 34, 28); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#10B981'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w / 2 - 14, h - 24); ctx.lineTo(w / 2 + 14, h - 24); ctx.lineTo(w / 2, h - 4); ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.98)'; ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center';
      let startY = speakerName ? 44 : 54;
      if (speakerName) { ctx.fillStyle = '#059669'; ctx.font = '900 22px sans-serif'; ctx.fillText(speakerName, w / 2, startY); startY += 32; }
      ctx.fillStyle = '#0F172A'; ctx.font = '800 24px sans-serif';
      wrappedLines.forEach((line, idx) => ctx.fillText(line, w / 2, startY + idx * 30));
    }, 500, 165);
    return { tex, planeW: 1.82, planeH: 0.59 };
  }, [speechBubbleText]);

  useEffect(() => () => { if (bubbleData?.tex) bubbleData.tex.dispose(); }, [bubbleData]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + seedOffset;
    const dt = Math.min(delta, 0.05);
    let walkingNow = isWalking;

    if (autoRotatePreview && outerGroupRef.current) {
      outerGroupRef.current.rotation.y += dt * 0.65;
    } else if (targetPosition && outerGroupRef.current) {
      const curX = outerGroupRef.current.position.x, curZ = outerGroupRef.current.position.z;
      if (Math.hypot(targetPosition[0] - curX, targetPosition[2] - curZ) > 0.03) {
        walkingNow = true;
        outerGroupRef.current.position.x = THREE.MathUtils.lerp(curX, targetPosition[0], dt * 8.5);
        outerGroupRef.current.position.z = THREE.MathUtils.lerp(curZ, targetPosition[2], dt * 8.5);
      }
      outerGroupRef.current.rotation.y = dampAngleY(outerGroupRef.current.rotation.y, rotationY, 10.5, dt);
    } else if (patrolZ && outerGroupRef.current) {
      const st = patrolState.current;
      if (st.pauseTimer > 0) { st.pauseTimer -= dt; walkingNow = false; }
      else {
        walkingNow = true;
        st.z += st.dir * dt * 0.65;
        if (st.z > patrolZ[1]) { st.z = patrolZ[1]; st.dir = -1; st.pauseTimer = 2.6; }
        else if (st.z < patrolZ[0]) { st.z = patrolZ[0]; st.dir = 1; st.pauseTimer = 2.6; }
        outerGroupRef.current.position.z = st.z;
        outerGroupRef.current.rotation.y = dampAngleY(outerGroupRef.current.rotation.y, st.dir > 0 ? 0.2 : Math.PI - 0.2, 9.5, dt);
      }
    }

    const targetWalk = walkingNow && !isSeated && !isSwimming ? 1 : 0;
    walkBlendRef.current += (targetWalk - walkBlendRef.current) * (1 - Math.exp(-11.0 * dt));
    if (walkBlendRef.current > 0.02) {
      walkPhaseRef.current += dt * (8.5 + walkBlendRef.current * 2.2);
    }
    const wb = walkBlendRef.current;
    const wp = walkPhaseRef.current;

    if (leftLegRef.current && rightLegRef.current) {
      const smooth = 1 - Math.exp(-13.0 * dt);
      if (isSwimming) {
        const kickFreq = walkingNow ? 13.5 : 5.2;
        const kickAmp = walkingNow ? 0.50 : 0.20;
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, Math.sin(t * kickFreq) * kickAmp, smooth);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -Math.sin(t * kickFreq) * kickAmp, smooth);
        leftLegRef.current.position.set(-0.080, 0.30, 0);
        rightLegRef.current.position.set(0.080, 0.30, 0);
      } else if (isSeated) {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -Math.PI / 2, smooth);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -Math.PI / 2, smooth);
        leftLegRef.current.position.z = THREE.MathUtils.lerp(leftLegRef.current.position.z, 0.085, smooth);
        rightLegRef.current.position.z = THREE.MathUtils.lerp(rightLegRef.current.position.z, 0.085, smooth);
        leftLegRef.current.position.y = THREE.MathUtils.lerp(leftLegRef.current.position.y, 0.29, smooth);
        rightLegRef.current.position.y = THREE.MathUtils.lerp(rightLegRef.current.position.y, 0.29, smooth);
      } else if (emote === 'dance') {
        const kick = Math.sin(t * 12.5) * (isSkirt ? 0.36 : 0.54);
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, kick, smooth);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -kick, smooth);
        leftLegRef.current.position.set(-0.080, 0.30, 0);
        rightLegRef.current.position.set(0.080, 0.30, 0);
      } else {
        const sw = Math.sin(wp) * (isSkirt ? 0.40 : 0.58) * wb;
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, sw, smooth);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -sw, smooth);
        leftLegRef.current.position.z = THREE.MathUtils.lerp(leftLegRef.current.position.z, 0, smooth);
        rightLegRef.current.position.z = THREE.MathUtils.lerp(rightLegRef.current.position.z, 0, smooth);
        leftLegRef.current.position.y = THREE.MathUtils.lerp(leftLegRef.current.position.y, 0.30, smooth);
        rightLegRef.current.position.y = THREE.MathUtils.lerp(rightLegRef.current.position.y, 0.30, smooth);
      }
    }

    // 2. 팔 관절 애니메이션 — X축(앞·위) 중심 회전 + 바깥쪽 Z벌림 (머리/몸통 관통 0%)
    // 주의: 왼팔(x<0) 바깥쪽은 rz < 0, 오른팔(x>0) 바깥쪽은 rz > 0
    if (leftArmRef.current && rightArmRef.current) {
      let lx = 0, ly = 0, lz = -0.10;
      let rx = 0, ry = 0, rz = 0.10;

      if (isSwimming) {
        if (walkingNow) {
          lx = -t * 7.6; lz = -0.24;
          rx = -t * 7.6 + Math.PI; rz = 0.24;
        } else {
          const scull = Math.sin(t * 4.2) * 0.32;
          lx = -0.95; lz = -0.58 - scull;
          rx = -0.95; rz = 0.58 + scull;
        }
      } else if (emote === 'bless') {
        lx = -2.05; ly = 0.08; lz = -0.22;
        rx = -2.05; ry = -0.08; rz = 0.22;
      } else if (emote === 'pray') {
        // 가슴 앞 두 손 모으기 (몸통 관통 없이 앞쪽에서 모임)
        lx = -1.18; ly = 0.30; lz = -0.08;
        rx = -1.18; ry = -0.30; rz = 0.08;
      } else if (emote === 'dance') {
        lx = -2.25 + Math.sin(t * 11) * 0.45; lz = -0.34;
        rx = -2.25 - Math.sin(t * 11) * 0.45; rz = 0.34;
      } else if (emote === 'praise' || emote === 'heart') {
        // 만세: 양팔을 앞·위(X = -2.72)로 번쩍 들고 바깥쪽으로 살짝 벌려 머리 관통 0%
        lx = -2.72; lz = -0.28;
        rx = -2.72; rz = 0.28;
      } else if (emote === 'wave' || autoWave || (patrolZ && !walkingNow)) {
        // 인사: 오른팔을 위로 올려 바깥쪽에서 좌우로 흔듦
        lx = 0; lz = -0.10;
        rx = -2.52; rz = 0.38 + Math.sin(t * 10) * 0.24;
      } else if (isSeated) {
        lx = -0.55; lz = -0.10;
        rx = -0.55; rz = 0.10;
      } else if (wb > 0.02) {
        const sw = Math.sin(wp) * 0.54 * wb;
        lx = -sw; lz = -0.08;
        rx = sw; rz = 0.08;
      }

      if (isSwimming && walkingNow) {
        leftArmRef.current.rotation.set(lx, ly, lz);
        rightArmRef.current.rotation.set(rx, ry, rz);
      } else {
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, lx, dt * 12);
        leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, ly, dt * 12);
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, lz, dt * 12);
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, rx, dt * 12);
        rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, ry, dt * 12);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, rz, dt * 12);
      }
    }

    // 3. 머리 회전
    if (headGroupRef.current) {
      const targetHeadX = isSwimming ? (walkingNow ? -0.88 : -0.32) : isPraying ? 0.24 : 0;
      const targetHeadY = isSwimming ? Math.sin(t * 3.8) * 0.14 : Math.cos(t * 1.4) * 0.06;
      headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, targetHeadX, dt * 10);
      headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, targetHeadY, dt * 10);
    }

    // 4. 루트 몸통 자세
    if (rootRef.current) {
      const targetPitchX = isSwimming ? (walkingNow ? Math.PI / 2.25 : 0.40) : 0;
      const targetRollZ = isSwimming && walkingNow ? Math.sin(t * 7.8) * 0.14 : 0;
      const jump = emote === 'dance' ? Math.abs(Math.sin(t * 12)) * 0.15 : 0;
      const idleBreath = !isSeated && !isSwimming ? Math.sin(t * 2.2) * 0.008 : 0;
      const bounce = Math.abs(Math.sin(wp)) * 0.038 * wb + idleBreath;
      const swimY = isSwimming ? (walkingNow ? 0.24 : 0.12) : 0;

      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetPitchX, dt * 9);
      rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, targetRollZ, dt * 9);
      const walkTwist = Math.sin(wp) * 0.075 * wb;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        emote === 'dance' ? Math.sin(t * 6) * 0.42 : walkTwist,
        dt * 14
      );
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        (isSeated ? 0.15 : 0) + bounce + jump + swimY,
        dt * 14
      );
    }
  });

  const absPlastic = useMemo(() => ({
    roughness: 0.145,
    metalness: 0.0,
    ior: 1.54,
    clearcoat: 0.90,
    clearcoatRoughness: 0.095,
    envMapIntensity: 1.15,
    roughnessMap: getAbsMicroRoughnessTexture()
  }), []);

  const renderArm = (side) => {
    const isLeft = side === 'left';
    const dir = isLeft ? -1 : 1;
    return (
      <group ref={isLeft ? leftArmRef : rightArmRef} position={[dir * 0.168, 0.654, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.047, 16, 14]} />
          <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
        </mesh>
        <mesh geometry={isLeft ? LEGO_ARM_LEFT_GEO : LEGO_ARM_RIGHT_GEO} castShadow>
          <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
        </mesh>
        <mesh position={[dir * 0.018, -0.238, 0.064]} rotation={[-0.36, 0, 0]}>
          <cylinderGeometry args={[0.042, 0.040, 0.018, 14]} />
          <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
        </mesh>
        <mesh position={[dir * 0.018, -0.256, 0.072]} rotation={[-0.36, 0, 0]} castShadow>
          <cylinderGeometry args={[0.029, 0.029, 0.038, 14]} />
          <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
        </mesh>
        <mesh geometry={LEGO_HAND_GEO} position={[dir * 0.018, -0.304, 0.094]} rotation={[0.14, -dir * 0.35, 0]} castShadow>
          <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
        </mesh>
      </group>
    );
  };

  // 정품 레고 관절 다리 (치마 착용 시 상단은 치마색/하단은 피부+슈즈로 자연스럽게 듀얼몰드)
  const legMainColor = isSkirt && !isSwimming ? legoYellow : pantsColor;

  return (
    <group ref={outerGroupRef} position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      {!isSwimming && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <circleGeometry args={[0.26, 16]} />
          <meshBasicMaterial color="#0F172A" transparent opacity={0.22} />
        </mesh>
      )}

      <group ref={rootRef}>
        {/* 1. 골반 벨트 블록 & 중앙 T-브리지 */}
        <RoundedBox args={[0.312, 0.066, 0.166]} position={[0, 0.346, 0]} radius={0.014} castShadow>
          <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
        </RoundedBox>
        <RoundedBox args={[0.044, 0.095, 0.152]} position={[0, 0.295, 0]} radius={0.01}>
          <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
        </RoundedBox>

        {/* 2. 여성 전용 플레어 스커트 오버레이 (허리~무릎 우아한 A라인 + 허리 벨트) */}
        {isSkirt && !isSwimming && (
          <group position={[0, isSeated ? 0.25 : 0.245, isSeated ? 0.04 : 0]} rotation={[isSeated ? -0.35 : 0, 0, 0]}>
            <mesh geometry={LEGO_FLARED_SKIRT_GEO} castShadow receiveShadow>
              <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
            </mesh>
            {/* 허리선 포인트 라인 */}
            <RoundedBox args={[0.322, 0.028, 0.182]} position={[0, 0.082, 0]} radius={0.008}>
              <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
            </RoundedBox>
          </group>
        )}

        {/* 3. 양쪽 정품 관절 다리 + 단차 슈즈 (남·여 공통 관절 동작) */}
        <group ref={leftLegRef} position={[-0.080, 0.30, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.072, 0.072, 0.128, 14]} />
            <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
          </mesh>
          <RoundedBox args={[0.128, 0.215, 0.146]} position={[0, -0.125, 0]} radius={0.022} castShadow>
            <meshPhysicalMaterial color={legMainColor} {...absPlastic} />
          </RoundedBox>
          {/* 정품 레고 발등 돌출 슈즈 */}
          <RoundedBox args={[0.130, 0.072, 0.192]} position={[0, -0.264, 0.024]} radius={0.020} castShadow>
            <meshPhysicalMaterial color={isSkirt ? shoeColor : pantsColor} {...absPlastic} />
          </RoundedBox>
          {/* 신발 밑창/포인트 띠 */}
          <RoundedBox args={[0.132, 0.020, 0.196]} position={[0, -0.292, 0.024]} radius={0.005}>
            <meshPhysicalMaterial color={shoeColor} {...absPlastic} />
          </RoundedBox>
        </group>

        <group ref={rightLegRef} position={[0.080, 0.30, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.072, 0.072, 0.128, 14]} />
            <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
          </mesh>
          <RoundedBox args={[0.128, 0.215, 0.146]} position={[0, -0.125, 0]} radius={0.022} castShadow>
            <meshPhysicalMaterial color={legMainColor} {...absPlastic} />
          </RoundedBox>
          <RoundedBox args={[0.130, 0.072, 0.192]} position={[0, -0.264, 0.024]} radius={0.020} castShadow>
            <meshPhysicalMaterial color={isSkirt ? shoeColor : pantsColor} {...absPlastic} />
          </RoundedBox>
          <RoundedBox args={[0.132, 0.020, 0.196]} position={[0, -0.292, 0.024]} radius={0.005}>
            <meshPhysicalMaterial color={shoeColor} {...absPlastic} />
          </RoundedBox>
        </group>

        {/* 4. 사다리꼴 베벨 레고 몸통 + 고해상도 의상 프린팅 */}
        <group position={[0, 0.382, 0]}>
          <mesh geometry={LEGO_TORSO_GEO} castShadow receiveShadow>
            <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
          </mesh>
          <mesh position={[0, 0.155, 0.086]}>
            <planeGeometry args={[0.22, 0.285]} />
            <meshStandardMaterial map={torsoPrintTex} transparent roughness={0.22} depthWrite={false} />
          </mesh>
        </group>

        {/* 5. 목 핀 & 크리스마스 목도리 */}
        <mesh position={[0, 0.728, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.068, 0.075, 14]} />
          <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
        </mesh>
        {festiveScarf && (
          <group position={[0, 0.71, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.115, 0.036, 10, 20]} />
              <meshPhysicalMaterial color="#C91A09" {...absPlastic} />
            </mesh>
            <RoundedBox args={[0.07, 0.16, 0.035]} position={[0.07, -0.08, 0.095]} rotation={[0.12, 0, -0.14]} radius={0.014}>
              <meshPhysicalMaterial color="#F4F6F8" {...absPlastic} />
            </RoundedBox>
          </group>
        )}

        {/* 6. 양팔 & 정품 두툼한 C-클로우 손 */}
        {renderArm('left')}
        {renderArm('right')}

        {/* 7. 베벨 원통 레고 머리 + 곡면 얼굴 프린팅 + 성별 분리 성형 헤어 */}
        <group ref={headGroupRef} position={[0, 0.875, 0]}>
          <mesh geometry={LEGO_HEAD_GEO} castShadow receiveShadow>
            <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
          </mesh>
          <mesh position={[0, -0.005, 0]}>
            <cylinderGeometry args={[0.166, 0.166, 0.20, 24, 1, true, -0.72, 1.44]} />
            <meshStandardMaterial map={faceTex} transparent roughness={0.18} depthWrite={false} />
          </mesh>
          <LegoHairPiece
            style={hairStyle}
            gender={gender}
            isSkirt={isSkirt}
            hairColor={hairColor}
          />
          {santaHat && <LegoSantaHat position={[0, 0.125, 0]} scale={1.06} />}
        </group>

        {/* 8. 이름표 & 말풍선 */}
        {nameTagTexture && (
          <Billboard position={[0, 1.38, 0]}>
            <mesh renderOrder={12}>
              <planeGeometry args={[1.55, 0.34]} />
              <meshBasicMaterial map={nameTagTexture} transparent depthTest={false} />
            </mesh>
          </Billboard>
        )}
        {bubbleData && (
          <Billboard position={[0, 1.68, 0]}>
            <mesh renderOrder={15}>
              <planeGeometry args={[bubbleData.planeW, bubbleData.planeH]} />
              <meshBasicMaterial map={bubbleData.tex} transparent depthTest={false} />
            </mesh>
          </Billboard>
        )}
      </group>
    </group>
  );
}