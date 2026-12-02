// src/metaverse/LegoMinifigure.js
// True Sculpted LEGO Minifigure (Lathe Head · Extruded Trapezoid Torso · Curved Arms & C-Claw Hands · Freestyle Swimming · Shared GPU Buffers)
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Billboard } from '@react-three/drei';
import * as THREE from 'three';

// =====================================================================
// 1. 공용 GPU 싱글톤 지오메트리 (전 층 수십 명 동시 렌더링 시 60FPS 방어)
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
    depth: 0.135,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.016
  });
  geo.translate(0, 0, -0.0675);
  geo.computeVertexNormals();
  return geo;
})();

const LEGO_SKIRT_GEO = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.172, 0.0);
  shape.lineTo(0.172, 0.0);
  shape.lineTo(0.152, 0.285);
  shape.lineTo(-0.152, 0.285);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.17,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.014
  });
  geo.translate(0, 0, -0.085);
  geo.computeVertexNormals();
  return geo;
})();

// =====================================================================
// 2. 고해상도 캔버스 텍스처 (얼굴 표정 프린팅 · 의상 프린팅 · 말풍선)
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
    const ey = h * 0.44;

    // 눈썹
    ctx.strokeStyle = '#18181B';
    ctx.lineCap = 'round';
    ctx.lineWidth = isFemale ? 8 : 11;
    if (expression === 'happy') {
      ctx.beginPath();
      ctx.moveTo(lx - 26, ey - 36);
      ctx.quadraticCurveTo(lx, ey - 48, lx + 24, ey - 36);
      ctx.moveTo(rx - 24, ey - 36);
      ctx.quadraticCurveTo(rx, ey - 48, rx + 26, ey - 36);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(lx - 26, ey - 34);
      ctx.quadraticCurveTo(lx, ey - 42, lx + 24, ey - 32);
      ctx.moveTo(rx - 24, ey - 32);
      ctx.quadraticCurveTo(rx, ey - 42, rx + 26, ey - 34);
      ctx.stroke();
    }

    // 선글라스 모드
    if (hasSunglasses) {
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.roundRect(lx - 48, ey - 28, 96, 56, 16);
      ctx.roundRect(rx - 48, ey - 28, 96, 56, 16);
      ctx.fill();
      ctx.fillRect(lx + 42, ey - 10, rx - lx - 84, 14);
      // 렌즈 사선 반사광
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 28, ey + 14);
      ctx.lineTo(lx + 6, ey - 16);
      ctx.moveTo(rx - 28, ey + 14);
      ctx.lineTo(rx + 6, ey - 16);
      ctx.stroke();
    } else if (expression === 'pray') {
      // 경건하게 감은 눈
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(lx, ey - 2, 22, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey - 2, 22, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (expression === 'happy') {
      // 반달 웃는 눈
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(lx, ey + 10, 22, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 10, 22, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      // 정통 레고 눈동자 + 하이라이트 캐치라이트
      [lx, rx].forEach((cx, i) => {
        ctx.fillStyle = '#18181B';
        ctx.beginPath();
        ctx.ellipse(cx, ey, 17, 21, 0, 0, Math.PI * 2);
        ctx.fill();

        // 상단 흰 캐치라이트
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx - 5, ey - 7, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 5, ey + 6, 3.0, 0, Math.PI * 2);
        ctx.fill();

        // 여성 피규어 속눈썹
        if (isFemale) {
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 6;
          const dir = i === 0 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(cx + dir * 14, ey - 8);
          ctx.lineTo(cx + dir * 27, ey - 16);
          ctx.moveTo(cx + dir * 15, ey - 1);
          ctx.lineTo(cx + dir * 26, ey - 4);
          ctx.stroke();
        }
      });
    }

    // 은은한 볼터치 (여성/웃음)
    if (isFemale || expression === 'happy') {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.34)';
      ctx.beginPath();
      ctx.ellipse(lx - 26, ey + 34, 18, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(rx + 26, ey + 34, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 입 표현
    const my = h * 0.72;
    if (expression === 'happy' || expression === 'talk') {
      ctx.fillStyle = '#7F1D1D';
      ctx.beginPath();
      ctx.arc(w / 2, my - 8, 30, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      // 치아 하이라이트
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(w / 2 - 22, my - 8, 44, 9);
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(w / 2, my - 8, 30, 0, Math.PI);
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w / 2 - 34, my - 4);
      ctx.quadraticCurveTo(w / 2, my + 18, w / 2 + 34, my - 4);
      ctx.stroke();
    }
  }, 512, 256);
}

function makeLegoTorsoPrintTexture({ shirtColor = '#0055BF', isFemale = false }) {
  return createCanvasTex((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    // 셔츠 목선 & 화이트 카라
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(w * 0.34, 0);
    ctx.lineTo(w * 0.50, h * 0.27);
    ctx.lineTo(w * 0.66, 0);
    ctx.closePath();
    ctx.fill();

    // 카라 외곽선
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.28, 0);
    ctx.lineTo(w * 0.44, h * 0.29);
    ctx.lineTo(w * 0.50, h * 0.20);
    ctx.lineTo(w * 0.56, h * 0.29);
    ctx.lineTo(w * 0.72, 0);
    ctx.stroke();

    if (isFemale) {
      // 여성 피규어: 부드러운 진주 목걸이 & 가디건/블라우스 허리선
      ctx.fillStyle = '#FEF3C7';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(w * 0.5 + i * 24, h * 0.20 + Math.abs(i) * -4, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.35);
      ctx.quadraticCurveTo(w * 0.24, h * 0.68, w * 0.14, h * 0.96);
      ctx.moveTo(w * 0.84, h * 0.35);
      ctx.quadraticCurveTo(w * 0.76, h * 0.68, w * 0.86, h * 0.96);
      ctx.stroke();
    } else {
      // 남성 피규어: 재킷 라펠 + 포인트 타이 + 가슴 배지/포켓
      const isDarkShirt = shirtColor.toLowerCase() === '#1e293b' || shirtColor.toLowerCase() === '#1e3a8a';
      ctx.fillStyle = isDarkShirt ? '#E11D48' : '#1E293B';
      ctx.beginPath();
      ctx.moveTo(w * 0.46, h * 0.16);
      ctx.lineTo(w * 0.54, h * 0.16);
      ctx.lineTo(w * 0.56, h * 0.68);
      ctx.lineTo(w * 0.50, h * 0.78);
      ctx.lineTo(w * 0.44, h * 0.68);
      ctx.closePath();
      ctx.fill();

      // 재킷 중앙 여밈선 & 단추 2개
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.50, h * 0.78);
      ctx.lineTo(w * 0.50, h);
      ctx.stroke();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.36, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 하단 벨트라인 힌트
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(w * 0.08, h * 0.90, w * 0.84, h * 0.08);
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
// 3. 성형 곡면 레고 헤어 파츠 5종 (사각 박스 완전 제거)
// =====================================================================
export function LegoHairPiece({ style = 'short', hairColor = '#27272A' }) {
  const hairMat = {
    color: hairColor,
    roughness: 0.22,
    metalness: 0.03,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18
  };

  // 공통 돔형 헤어 캡
  const baseDome = (
    <mesh position={[0, 0.065, -0.008]} castShadow>
      <sphereGeometry args={[0.178, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
      <meshPhysicalMaterial {...hairMat} />
    </mesh>
  );

  if (style === 'long_wave') {
    return (
      <group>
        {baseDome}
        {/* 가르마 앞머리 웨이브 */}
        <mesh position={[-0.08, 0.115, 0.115]} rotation={[0.25, 0.3, 0.45]} castShadow>
          <capsuleGeometry args={[0.048, 0.10, 6, 10]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0.08, 0.115, 0.115]} rotation={[0.25, -0.3, -0.45]} castShadow>
          <capsuleGeometry args={[0.048, 0.10, 6, 10]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 좌우 긴 웨이브 사이드 */}
        <mesh position={[-0.165, -0.055, -0.015]} rotation={[0.08, 0, 0.12]} castShadow>
          <capsuleGeometry args={[0.056, 0.26, 6, 12]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0.165, -0.055, -0.015]} rotation={[0.08, 0, -0.12]} castShadow>
          <capsuleGeometry args={[0.056, 0.26, 6, 12]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 뒷머리 볼륨 */}
        <mesh position={[0, -0.06, -0.145]} rotation={[-0.1, 0, 0]} castShadow>
          <capsuleGeometry args={[0.135, 0.22, 6, 14]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
      </group>
    );
  }

  if (style === 'bob') {
    return (
      <group>
        {baseDome}
        {/* 부드러운 일자/곡선 앞머리 */}
        <mesh position={[0, 0.118, 0.118]} rotation={[0.15, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.046, 0.19, 6, 12]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 양옆 C컬 단발 */}
        <mesh position={[-0.165, 0.0, 0.0]} rotation={[0, 0, 0.12]} castShadow>
          <capsuleGeometry args={[0.055, 0.16, 6, 12]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0.165, 0.0, 0.0]} rotation={[0, 0, -0.12]} castShadow>
          <capsuleGeometry args={[0.055, 0.16, 6, 12]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0, -0.005, -0.138]} castShadow>
          <capsuleGeometry args={[0.13, 0.13, 6, 14]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
      </group>
    );
  }

  if (style === 'bun') {
    return (
      <group>
        {baseDome}
        {/* 슬릭 앞머리 */}
        <mesh position={[-0.07, 0.12, 0.11]} rotation={[0.2, 0.2, 0.35]} castShadow>
          <capsuleGeometry args={[0.042, 0.09, 6, 10]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0.07, 0.12, 0.11]} rotation={[0.2, -0.2, -0.35]} castShadow>
          <capsuleGeometry args={[0.042, 0.09, 6, 10]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 상단 올림머리 번 + 헤어밴드 */}
        <mesh position={[0, 0.245, -0.09]} castShadow>
          <sphereGeometry args={[0.095, 16, 14]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0, 0.185, -0.075]} rotation={[0.45, 0, 0]}>
          <torusGeometry args={[0.068, 0.015, 8, 16]} />
          <meshPhysicalMaterial color="#F472B6" roughness={0.18} clearcoat={0.85} />
        </mesh>
      </group>
    );
  }

  if (style === 'parted') {
    return (
      <group>
        {baseDome}
        {/* 입체 볼륨 가르마 웨이브 (IMG_4279 스타일) */}
        <mesh position={[-0.055, 0.15, 0.105]} rotation={[0.18, 0.15, 0.28]} castShadow>
          <capsuleGeometry args={[0.056, 0.12, 6, 12]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0.088, 0.135, 0.105]} rotation={[0.15, -0.25, -0.38]} castShadow>
          <capsuleGeometry args={[0.046, 0.08, 6, 10]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        {/* 구레나룻 & 뒷머리 곡면 */}
        <mesh position={[-0.162, 0.045, -0.02]} castShadow>
          <capsuleGeometry args={[0.036, 0.08, 6, 10]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0.162, 0.045, -0.02]} castShadow>
          <capsuleGeometry args={[0.036, 0.08, 6, 10]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
        <mesh position={[0, 0.035, -0.145]} castShadow>
          <capsuleGeometry args={[0.115, 0.07, 6, 12]} />
          <meshPhysicalMaterial {...hairMat} />
        </mesh>
      </group>
    );
  }

  // 기본 숏컷
  return (
    <group>
      {baseDome}
      <mesh position={[0, 0.13, 0.112]} rotation={[0.15, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.046, 0.16, 6, 12]} />
        <meshPhysicalMaterial {...hairMat} />
      </mesh>
      <mesh position={[0, 0.04, -0.142]} castShadow>
        <capsuleGeometry args={[0.112, 0.06, 6, 12]} />
        <meshPhysicalMaterial {...hairMat} />
      </mesh>
    </group>
  );
}

// =====================================================================
// 4. 정품 성형 레고 미니피규어 (전 층 100% 호환 + 수영 애니메이션 탑재)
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
  hairStyle = 'short',
  isSkirt = false,
  autoWave = false,
  hasSunglasses = false,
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
  const legoYellow = '#F5CD2F';

  const isPraying = emote === 'pray';
  const isHappy = emote === 'dance' || emote === 'praise' || emote === 'heart';
  const isTalking = Boolean(speechBubbleText);

  const faceExpression = isPraying ? 'pray' : isHappy ? 'happy' : isTalking ? 'talk' : 'normal';

  const faceTex = useMemo(
    () => makeLegoFaceTexture({ isFemale, expression: faceExpression, hasSunglasses }),
    [isFemale, faceExpression, hasSunglasses]
  );

  const torsoPrintTex = useMemo(
    () => makeLegoTorsoPrintTexture({ shirtColor, isFemale }),
    [shirtColor, isFemale]
  );

  useEffect(() => () => { faceTex.dispose(); }, [faceTex]);
  useEffect(() => () => { torsoPrintTex.dispose(); }, [torsoPrintTex]);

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
      outerGroupRef.current.rotation.y = THREE.MathUtils.lerp(outerGroupRef.current.rotation.y, rotationY, dt * 9.0);
    } else if (patrolZ && outerGroupRef.current) {
      const st = patrolState.current;
      if (st.pauseTimer > 0) { st.pauseTimer -= dt; walkingNow = false; }
      else {
        walkingNow = true;
        st.z += st.dir * dt * 0.65;
        if (st.z > patrolZ[1]) { st.z = patrolZ[1]; st.dir = -1; st.pauseTimer = 2.6; }
        else if (st.z < patrolZ[0]) { st.z = patrolZ[0]; st.dir = 1; st.pauseTimer = 2.6; }
        outerGroupRef.current.position.z = st.z;
        outerGroupRef.current.rotation.y = st.dir > 0 ? 0.2 : Math.PI - 0.2;
      }
    }

    // 1. 다리 애니메이션 (수영 발차기 · 착석 · 댄스 · 보행)
    if (leftLegRef.current && rightLegRef.current) {
      if (isSwimming) {
        const kickFreq = walkingNow ? 14.0 : 5.5;
        const kickAmp = walkingNow ? 0.52 : 0.22;
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, Math.sin(t * kickFreq) * kickAmp, dt * 14);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -Math.sin(t * kickFreq) * kickAmp, dt * 14);
        leftLegRef.current.position.set(-0.082, 0.30, 0);
        rightLegRef.current.position.set(0.082, 0.30, 0);
      } else if (isSeated) {
        leftLegRef.current.rotation.x = -Math.PI / 2;
        rightLegRef.current.rotation.x = -Math.PI / 2;
        leftLegRef.current.position.set(-0.082, 0.29, 0.09);
        rightLegRef.current.position.set(0.082, 0.29, 0.09);
      } else if (emote === 'dance') {
        const kick = Math.sin(t * 14.0) * 0.62;
        leftLegRef.current.rotation.x = kick;
        rightLegRef.current.rotation.x = -kick;
        leftLegRef.current.position.set(-0.082, 0.30, 0);
        rightLegRef.current.position.set(0.082, 0.30, 0);
      } else if (walkingNow) {
        const sw = Math.sin(t * 10.5) * 0.62;
        leftLegRef.current.rotation.x = sw;
        rightLegRef.current.rotation.x = -sw;
        leftLegRef.current.position.set(-0.082, 0.30, 0);
        rightLegRef.current.position.set(0.082, 0.30, 0);
      } else {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, dt * 12);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, dt * 12);
        leftLegRef.current.position.set(-0.082, 0.30, 0);
        rightLegRef.current.position.set(0.082, 0.30, 0);
      }
    }

    // 2. 팔 애니메이션 (자유형 스트로크 · 물 위 부유 · 이모트 · 보행)
    if (leftArmRef.current && rightArmRef.current) {
      if (isSwimming) {
        if (walkingNow) {
          // 자유형 교대 팔 젓기
          leftArmRef.current.rotation.set(-t * 7.8, 0, -0.22);
          rightArmRef.current.rotation.set(-t * 7.8 + Math.PI, 0, 0.22);
        } else {
          // 물 위에서 부드럽게 헤엄치며 떠 있기
          const scull = Math.sin(t * 4.2) * 0.42;
          leftArmRef.current.rotation.set(-0.85, 0, -0.65 - scull);
          rightArmRef.current.rotation.set(-0.85, 0, 0.65 + scull);
        }
      } else if (emote === 'bless') {
        leftArmRef.current.rotation.set(-2.05, 0, 0.22);
        rightArmRef.current.rotation.set(-2.05, 0, -0.22);
      } else if (emote === 'pray') {
        leftArmRef.current.rotation.set(-1.15, 0, -0.32);
        rightArmRef.current.rotation.set(-1.15, 0, 0.32);
      } else if (emote === 'dance') {
        leftArmRef.current.rotation.set(0, 0, 2.4 + Math.sin(t * 12) * 0.38);
        rightArmRef.current.rotation.set(0, 0, -2.4 + Math.cos(t * 12) * 0.38);
      } else if (emote === 'praise' || emote === 'heart') {
        leftArmRef.current.rotation.set(0.1, 0, 2.65);
        rightArmRef.current.rotation.set(0.1, 0, -2.65);
      } else if (emote === 'wave' || autoWave || (patrolZ && !walkingNow)) {
        rightArmRef.current.rotation.set(0.15, 0, -2.35 + Math.sin(t * 10) * 0.35);
        leftArmRef.current.rotation.set(0, 0, 0.08);
      } else if (isSeated) {
        leftArmRef.current.rotation.set(-0.52, 0, 0.08);
        rightArmRef.current.rotation.set(-0.52, 0, -0.08);
      } else if (walkingNow) {
        const sw = Math.sin(t * 10.5) * 0.55;
        leftArmRef.current.rotation.set(-sw, 0, 0.08);
        rightArmRef.current.rotation.set(sw, 0, -0.08);
      } else {
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, dt * 10);
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.06, dt * 10);
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, dt * 10);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.06, dt * 10);
      }
    }

    // 3. 머리 회전 (수영 시 앞을 보기 위해 고개를 들어 올림)
    if (headGroupRef.current) {
      const targetHeadX = isSwimming ? (walkingNow ? -0.88 : -0.35) : isPraying ? 0.28 : 0;
      const targetHeadY = isSwimming ? Math.sin(t * 3.8) * 0.14 : Math.cos(t * 1.4) * 0.07;
      headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, targetHeadX, dt * 10);
      headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, targetHeadY, dt * 10);
    }

    // 4. 루트 몸통 자세 (수평 수영 전환 · 부력 롤링 · 보행 바운스)
    if (rootRef.current) {
      const targetPitchX = isSwimming ? (walkingNow ? Math.PI / 2.25 : 0.42) : 0;
      const targetRollZ = isSwimming && walkingNow ? Math.sin(t * 7.8) * 0.15 : 0;
      const jump = emote === 'dance' ? Math.abs(Math.sin(t * 12)) * 0.16 : 0;
      const bounce = walkingNow && !isSeated && !isSwimming ? Math.abs(Math.sin(t * 10.5)) * 0.042 : 0;
      const swimY = isSwimming ? (walkingNow ? 0.26 : 0.12) : 0;

      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetPitchX, dt * 9);
      rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, targetRollZ, dt * 9);
      rootRef.current.rotation.y = emote === 'dance' ? Math.sin(t * 6) * 0.45 : 0;
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        (isSeated ? 0.15 : 0) + bounce + jump + swimY,
        dt * 14
      );
    }
  });

  const absPlastic = { roughness: 0.16, metalness: 0.02, clearcoat: 0.9, clearcoatRoughness: 0.1 };

  const renderArm = (side) => {
    const isLeft = side === 'left';
    const dir = isLeft ? -1 : 1;
    return (
      <group ref={isLeft ? leftArmRef : rightArmRef} position={[dir * 0.165, 0.655, 0]}>
        {/* 둥근 어깨 볼 조인트 */}
        <mesh castShadow>
          <sphereGeometry args={[0.048, 12, 12]} />
          <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
        </mesh>
        {/* 상완 (바깥쪽으로 살짝 벌어진 레고 곡선 팔) */}
        <group rotation={[0, 0, dir * 0.16]}>
          <mesh position={[0, -0.068, 0]} castShadow>
            <cylinderGeometry args={[0.044, 0.041, 0.135, 12]} />
            <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
          </mesh>
          {/* 팔꿈치 관절 & 앞으로 굽은 전완 */}
          <group position={[0, -0.132, 0]} rotation={[-0.28, 0, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.041, 10, 10]} />
              <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
            </mesh>
            <mesh position={[0, -0.058, 0]} castShadow>
              <cylinderGeometry args={[0.040, 0.036, 0.115, 12]} />
              <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
            </mesh>
            {/* 노란 손목 핀 */}
            <mesh position={[0, -0.125, 0]} castShadow>
              <cylinderGeometry args={[0.026, 0.026, 0.036, 10]} />
              <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
            </mesh>
            {/* 정통 레고 C자형 집게손 (앞쪽 개방 + 라운드 끝단) */}
            <group position={[0, -0.175, 0.014]} rotation={[0, -Math.PI / 2, 0.9]}>
              <mesh castShadow>
                <torusGeometry args={[0.044, 0.017, 10, 16, Math.PI * 1.38]} />
                <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
              </mesh>
              <mesh position={[0.044, 0, 0]}>
                <sphereGeometry args={[0.017, 8, 8]} />
                <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
              </mesh>
              <mesh position={[Math.cos(Math.PI * 1.38) * 0.044, Math.sin(Math.PI * 1.38) * 0.044, 0]}>
                <sphereGeometry args={[0.017, 8, 8]} />
                <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    );
  };

  return (
    <group ref={outerGroupRef} position={position} rotation={[0, rotationY, 0]} onClick={onClick}>
      {!isSwimming && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <circleGeometry args={[0.26, 16]} />
          <meshBasicMaterial color="#0F172A" transparent opacity={0.22} />
        </mesh>
      )}

      <group ref={rootRef}>
        {/* 1. 골반 벨트 블록 */}
        <RoundedBox args={[0.315, 0.068, 0.165]} position={[0, 0.345, 0]} radius={0.014} castShadow>
          <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
        </RoundedBox>
        <RoundedBox args={[0.048, 0.09, 0.15]} position={[0, 0.295, 0]} radius={0.01}>
          <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
        </RoundedBox>

        {/* 2. 다리 또는 레고 경사 스커트 브릭 */}
        {isFemale && !isSeated && !isSwimming ? (
          <mesh geometry={LEGO_SKIRT_GEO} position={[0, 0.015, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
          </mesh>
        ) : (
          <>
            <group ref={leftLegRef} position={[-0.082, 0.30, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.072, 0.072, 0.132, 14]} />
                <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
              </mesh>
              <RoundedBox args={[0.132, 0.245, 0.145]} position={[0, -0.14, 0]} radius={0.014} castShadow>
                <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
              </RoundedBox>
              <RoundedBox args={[0.132, 0.072, 0.188]} position={[0, -0.262, 0.022]} radius={0.012} castShadow>
                <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
              </RoundedBox>
            </group>

            <group ref={rightLegRef} position={[0.082, 0.30, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.072, 0.072, 0.132, 14]} />
                <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
              </mesh>
              <RoundedBox args={[0.132, 0.245, 0.145]} position={[0, -0.14, 0]} radius={0.014} castShadow>
                <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
              </RoundedBox>
              <RoundedBox args={[0.132, 0.072, 0.188]} position={[0, -0.262, 0.022]} radius={0.012} castShadow>
                <meshPhysicalMaterial color={pantsColor} {...absPlastic} />
              </RoundedBox>
            </group>
          </>
        )}

        {/* 3. 사다리꼴 베벨 레고 몸통 + 고해상도 의상 프린팅 */}
        <group position={[0, 0.382, 0]}>
          <mesh geometry={LEGO_TORSO_GEO} castShadow receiveShadow>
            <meshPhysicalMaterial color={shirtColor} {...absPlastic} />
          </mesh>
          <mesh position={[0, 0.155, 0.086]}>
            <planeGeometry args={[0.22, 0.285]} />
            <meshStandardMaterial map={torsoPrintTex} transparent roughness={0.2} depthWrite={false} />
          </mesh>
        </group>

        {/* 4. 목 핀 */}
        <mesh position={[0, 0.728, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.068, 0.075, 14]} />
          <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
        </mesh>

        {/* 5. 양팔 & C자형 집게손 */}
        {renderArm('left')}
        {renderArm('right')}

        {/* 6. 베벨 원통 레고 머리 + 곡면 얼굴 프린팅 + 성형 헤어 */}
        <group ref={headGroupRef} position={[0, 0.875, 0]}>
          <mesh geometry={LEGO_HEAD_GEO} castShadow receiveShadow>
            <meshPhysicalMaterial color={legoYellow} {...absPlastic} />
          </mesh>

          {/* 곡면 얼굴 프린팅 데칼 (실제 레고 프린트처럼 원통 표면에 밀착) */}
          <mesh position={[0, -0.005, 0]}>
            <cylinderGeometry args={[0.166, 0.166, 0.20, 24, 1, true, -0.72, 1.44]} />
            <meshStandardMaterial map={faceTex} transparent roughness={0.18} depthWrite={false} />
          </mesh>

          <LegoHairPiece style={hairStyle || (isFemale ? 'bob' : 'short')} hairColor={hairColor} />
        </group>

        {/* 7. 이름표 & 말풍선 */}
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