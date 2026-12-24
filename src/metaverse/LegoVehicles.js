// src/metaverse/LegoVehicles.js
// High-Detail LEGO City & Speed Champions 3D Vehicle Library (Zero GLB Dependency · 1F & 7F Shared)
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { getBeveledLegoStudGeo, getAbsMicroRoughnessTexture } from './LegoBrickCore';

const ABS_GLOSS = {
  roughness: 0.135,
  metalness: 0.0,
  ior: 1.54,
  clearcoat: 0.94,
  clearcoatRoughness: 0.08,
  envMapIntensity: 1.2,
  get roughnessMap() { return getAbsMicroRoughnessTexture(); }
};

const ABS_DARK = {
  roughness: 0.20,
  metalness: 0.04,
  ior: 1.54,
  clearcoat: 0.78,
  clearcoatRoughness: 0.14
};

const GLASS_TINT = {
  color: '#1E293B',
  transparent: true,
  opacity: 0.70,
  roughness: 0.04,
  metalness: 0.05,
  ior: 1.58,
  clearcoat: 1.0,
  clearcoatRoughness: 0.04,
  envMapIntensity: 1.4
};

// 공통 레고 고무 타이어 + 메탈릭 림 휠
function LegoWheel({ position = [0, 0, 0], radius = 0.22, width = 0.16, rimColor = '#CBD5E1', spinRef }) {
  return (
    <group position={position}>
      <group ref={spinRef}>
        {/* 고무 타이어 */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[radius, radius, width, 20]} />
          <meshStandardMaterial color="#18181B" roughness={0.78} metalness={0.05} />
        </mesh>
        {/* 메탈릭 휠 림 */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.62, radius * 0.62, width + 0.014, 16]} />
          <meshPhysicalMaterial color={rimColor} roughness={0.22} metalness={0.75} clearcoat={0.8} />
        </mesh>
        {/* 중앙 허브 스터드 & 스포크 포인트 */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.24, radius * 0.24, width + 0.028, 12]} />
          <meshPhysicalMaterial color="#1E293B" roughness={0.3} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[width + 0.022, radius * 0.95, 0.035]} />
          <meshStandardMaterial color={rimColor} metalness={0.7} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

// =====================================================================
// 1. 레고 스피드 챔피언스 슈퍼카 (60406 / 포드GT·람보르기니 스타일)
// =====================================================================
export function LegoSpeedSupercar({
  primaryColor = '#06B6D4',
  accentColor = '#18181B',
  stripeColor = '#F43F5E',
  isMoving = false,
  speed = 4.0,
  scale = 1.0
}) {
  const wFL = useRef();
  const wFR = useRef();
  const wRL = useRef();
  const wRR = useRef();

  useFrame((_, delta) => {
    if (!isMoving) return;
    const rot = delta * speed * 4.2;
    [wFL, wFR, wRL, wRR].forEach((r) => {
      if (r.current) r.current.rotation.x += rot;
    });
  });

  return (
    <group scale={[scale, scale, scale]}>
      {/* 하부 섀시 & 사이드 스커트 */}
      <RoundedBox args={[1.08, 0.14, 2.38]} position={[0, 0.20, 0]} radius={0.02} castShadow receiveShadow>
        <meshPhysicalMaterial color={accentColor} {...ABS_DARK} />
      </RoundedBox>
      {/* 프론트 스플리터 (레이싱 립) */}
      <RoundedBox args={[1.14, 0.06, 0.26]} position={[0, 0.14, 1.18]} radius={0.015} castShadow>
        <meshPhysicalMaterial color={stripeColor} {...ABS_GLOSS} />
      </RoundedBox>

      {/* 메인 차체 바디 */}
      <RoundedBox args={[1.06, 0.24, 2.26]} position={[0, 0.34, 0]} radius={0.03} castShadow receiveShadow>
        <meshPhysicalMaterial color={primaryColor} {...ABS_GLOSS} />
      </RoundedBox>
      {/* 사이드 레이싱 스트라이프 */}
      <RoundedBox args={[1.10, 0.07, 1.45]} position={[0, 0.31, 0]} radius={0.01}>
        <meshPhysicalMaterial color={stripeColor} {...ABS_GLOSS} />
      </RoundedBox>

      {/* 낮은 경사 후드 + 본넷 스터드 4개 */}
      <RoundedBox args={[0.92, 0.10, 0.72]} position={[0, 0.45, 0.74]} rotation={[0.14, 0, 0]} radius={0.02} castShadow>
        <meshPhysicalMaterial color={primaryColor} {...ABS_GLOSS} />
      </RoundedBox>
      {[-0.22, 0.22].map((sx, i) =>
        [0.62, 0.88].map((sz, j) => (
          <mesh key={`hs_${i}_${j}`} position={[sx, 0.51, sz]} castShadow>
            <primitive object={getBeveledLegoStudGeo()} attach="geometry" />
            <meshPhysicalMaterial color={primaryColor} {...ABS_GLOSS} />
          </mesh>
        ))
      )}

      {/* 4륜 휠 아치 펜더 */}
      {[[-0.52, 0.74], [0.52, 0.74], [-0.52, -0.74], [0.52, -0.74]].map(([fx, fz], idx) => (
        <RoundedBox key={idx} args={[0.14, 0.22, 0.56]} position={[fx, 0.38, fz]} radius={0.03} castShadow>
          <meshPhysicalMaterial color={primaryColor} {...ABS_GLOSS} />
        </RoundedBox>
      ))}

      {/* 경사 유리창 캐빈 & 루프 */}
      <RoundedBox args={[0.88, 0.28, 0.94]} position={[0, 0.58, -0.08]} radius={0.04} castShadow>
        <meshPhysicalMaterial {...GLASS_TINT} />
      </RoundedBox>
      <RoundedBox args={[0.82, 0.07, 0.64]} position={[0, 0.73, -0.14]} radius={0.02} castShadow>
        <meshPhysicalMaterial color={accentColor} {...ABS_GLOSS} />
      </RoundedBox>
      {/* 루프 중앙 레고 스터드 4개 */}
      {[-0.18, 0.18].map((sx, i) =>
        [-0.28, 0.0].map((sz, j) => (
          <mesh key={`rs_${i}_${j}`} position={[sx, 0.78, sz]} castShadow>
            <primitive object={getBeveledLegoStudGeo()} attach="geometry" />
            <meshPhysicalMaterial color={accentColor} {...ABS_GLOSS} />
          </mesh>
        ))
      )}

      {/* 리어 엔진 데크 & GT 윙 스포일러 */}
      <RoundedBox args={[0.88, 0.12, 0.52]} position={[0, 0.48, -0.82]} rotation={[-0.12, 0, 0]} radius={0.02} castShadow>
        <meshPhysicalMaterial color={accentColor} {...ABS_DARK} />
      </RoundedBox>
      <mesh position={[-0.32, 0.62, -1.04]} castShadow><boxGeometry args={[0.05, 0.24, 0.08]} /><meshPhysicalMaterial color={accentColor} {...ABS_DARK} /></mesh>
      <mesh position={[0.32, 0.62, -1.04]} castShadow><boxGeometry args={[0.05, 0.24, 0.08]} /><meshPhysicalMaterial color={accentColor} {...ABS_DARK} /></mesh>
      <RoundedBox args={[1.14, 0.05, 0.24]} position={[0, 0.75, -1.08]} rotation={[-0.14, 0, 0]} radius={0.015} castShadow>
        <meshPhysicalMaterial color={stripeColor} {...ABS_GLOSS} />
      </RoundedBox>

      {/* 프론트 LED 헤드라이트 & 그릴 */}
      <mesh position={[-0.36, 0.36, 1.14]}><boxGeometry args={[0.24, 0.09, 0.04]} /><meshStandardMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.6} /></mesh>
      <mesh position={[0.36, 0.36, 1.14]}><boxGeometry args={[0.24, 0.09, 0.04]} /><meshStandardMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.6} /></mesh>
      <mesh position={[0, 0.28, 1.15]}><boxGeometry args={[0.42, 0.10, 0.04]} /><meshStandardMaterial color="#0F172A" roughness={0.4} /></mesh>

      {/* 리어 테일램프 & 듀얼 머플러 */}
      <mesh position={[-0.36, 0.36, -1.14]}><boxGeometry args={[0.26, 0.09, 0.04]} /><meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.8} /></mesh>
      <mesh position={[0.36, 0.36, -1.14]}><boxGeometry args={[0.26, 0.09, 0.04]} /><meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.8} /></mesh>
      <mesh position={[-0.18, 0.18, -1.20]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.045, 0.10, 12]} /><meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} /></mesh>
      <mesh position={[0.18, 0.18, -1.20]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.045, 0.10, 12]} /><meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} /></mesh>

      {/* 4륜 레고 타이어 */}
      <LegoWheel position={[-0.56, 0.21, 0.74]} radius={0.21} width={0.16} rimColor="#E2E8F0" spinRef={wFL} />
      <LegoWheel position={[0.56, 0.21, 0.74]} radius={0.21} width={0.16} rimColor="#E2E8F0" spinRef={wFR} />
      <LegoWheel position={[-0.56, 0.21, -0.74]} radius={0.21} width={0.16} rimColor="#E2E8F0" spinRef={wRL} />
      <LegoWheel position={[0.56, 0.21, -0.74]} radius={0.21} width={0.16} rimColor="#E2E8F0" spinRef={wRR} />
    </group>
  );
}

// =====================================================================
// 2. 레고 시티 화이트 SUV (필로티 주차장 & 7F 시티 공용)
// =====================================================================
export function LegoCitySUV({ bodyColor = '#F4F6F8', trimColor = '#1E293B', scale = 1.0 }) {
  return (
    <group scale={[scale, scale, scale]}>
      {/* 하부 섀시 & 범퍼 */}
      <RoundedBox args={[1.38, 0.18, 2.75]} position={[0, 0.28, 0]} radius={0.025} castShadow receiveShadow>
        <meshPhysicalMaterial color={trimColor} {...ABS_DARK} />
      </RoundedBox>
      {/* 메인 SUV 차체 */}
      <RoundedBox args={[1.34, 0.36, 2.62]} position={[0, 0.50, 0]} radius={0.03} castShadow receiveShadow>
        <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
      </RoundedBox>
      {/* 캐빈 유리창 영역 */}
      <RoundedBox args={[1.22, 0.42, 1.54]} position={[0, 0.86, -0.22]} radius={0.03} castShadow>
        <meshPhysicalMaterial {...GLASS_TINT} />
      </RoundedBox>
      {/* 루프 & 루프랙 + 스터드 */}
      <RoundedBox args={[1.26, 0.08, 1.50]} position={[0, 1.09, -0.22]} radius={0.02} castShadow>
        <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
      </RoundedBox>
      <RoundedBox args={[0.06, 0.06, 1.24]} position={[-0.52, 1.15, -0.22]} radius={0.01}><meshPhysicalMaterial color={trimColor} {...ABS_DARK} /></RoundedBox>
      <RoundedBox args={[0.06, 0.06, 1.24]} position={[0.52, 1.15, -0.22]} radius={0.01}><meshPhysicalMaterial color={trimColor} {...ABS_DARK} /></RoundedBox>
      {[-0.24, 0.24].map((sx, i) =>
        [-0.65, -0.22, 0.22].map((sz, j) => (
          <mesh key={`suv_s_${i}_${j}`} position={[sx, 1.14, sz]} castShadow>
            <primitive object={getBeveledLegoStudGeo()} attach="geometry" />
            <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
          </mesh>
        ))
      )}

      {/* 프론트 그릴 & 헤드라이트 */}
      <mesh position={[0, 0.50, 1.32]}><boxGeometry args={[0.64, 0.18, 0.04]} /><meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} /></mesh>
      <mesh position={[-0.48, 0.52, 1.32]}><boxGeometry args={[0.24, 0.14, 0.04]} /><meshStandardMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.4} /></mesh>
      <mesh position={[0.48, 0.52, 1.32]}><boxGeometry args={[0.24, 0.14, 0.04]} /><meshStandardMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.4} /></mesh>

      {/* 후면 스페어 타이어 & 테일램프 */}
      <mesh position={[0, 0.64, -1.36]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.24, 0.14, 18]} />
        <meshStandardMaterial color="#18181B" roughness={0.75} />
      </mesh>
      <mesh position={[-0.50, 0.52, -1.32]}><boxGeometry args={[0.20, 0.16, 0.04]} /><meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.5} /></mesh>
      <mesh position={[0.50, 0.52, -1.32]}><boxGeometry args={[0.20, 0.16, 0.04]} /><meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.5} /></mesh>

      {/* 4륜 오프로드 타이어 */}
      <LegoWheel position={[-0.70, 0.27, 0.84]} radius={0.27} width={0.18} rimColor="#E2E8F0" />
      <LegoWheel position={[0.70, 0.27, 0.84]} radius={0.27} width={0.18} rimColor="#E2E8F0" />
      <LegoWheel position={[-0.70, 0.27, -0.84]} radius={0.27} width={0.18} rimColor="#E2E8F0" />
      <LegoWheel position={[0.70, 0.27, -0.84]} radius={0.27} width={0.18} rimColor="#E2E8F0" />
    </group>
  );
}

// =====================================================================
// 3. 레고 시티 스카이블루 세단 (필로티 주차장 & 7F 시티 공용)
// =====================================================================
export function LegoCitySedan({ bodyColor = '#38BDF8', trimColor = '#1E293B', scale = 1.0 }) {
  return (
    <group scale={[scale, scale, scale]}>
      {/* 하부 섀시 */}
      <RoundedBox args={[1.30, 0.15, 2.68]} position={[0, 0.24, 0]} radius={0.02} castShadow receiveShadow>
        <meshPhysicalMaterial color={trimColor} {...ABS_DARK} />
      </RoundedBox>
      {/* 세단 바디 */}
      <RoundedBox args={[1.28, 0.30, 2.58]} position={[0, 0.44, 0]} radius={0.03} castShadow receiveShadow>
        <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
      </RoundedBox>
      {/* 캐빈 유리창 & 루프 */}
      <RoundedBox args={[1.14, 0.34, 1.22]} position={[0, 0.74, -0.08]} radius={0.035} castShadow>
        <meshPhysicalMaterial {...GLASS_TINT} />
      </RoundedBox>
      <RoundedBox args={[1.12, 0.07, 0.96]} position={[0, 0.93, -0.08]} radius={0.02} castShadow>
        <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
      </RoundedBox>
      {[-0.22, 0.22].map((sx, i) =>
        [-0.30, 0.12].map((sz, j) => (
          <mesh key={`sed_s_${i}_${j}`} position={[sx, 0.98, sz]} castShadow>
            <primitive object={getBeveledLegoStudGeo()} attach="geometry" />
            <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
          </mesh>
        ))
      )}

      {/* 헤드라이트 & 테일램프 */}
      <mesh position={[-0.44, 0.46, 1.30]}><boxGeometry args={[0.24, 0.11, 0.04]} /><meshStandardMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.4} /></mesh>
      <mesh position={[0.44, 0.46, 1.30]}><boxGeometry args={[0.24, 0.11, 0.04]} /><meshStandardMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.4} /></mesh>
      <mesh position={[-0.44, 0.46, -1.30]}><boxGeometry args={[0.26, 0.11, 0.04]} /><meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.5} /></mesh>
      <mesh position={[0.44, 0.46, -1.30]}><boxGeometry args={[0.26, 0.11, 0.04]} /><meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.5} /></mesh>

      {/* 4륜 레고 타이어 */}
      <LegoWheel position={[-0.66, 0.23, 0.80]} radius={0.23} width={0.16} rimColor="#E2E8F0" />
      <LegoWheel position={[0.66, 0.23, 0.80]} radius={0.23} width={0.16} rimColor="#E2E8F0" />
      <LegoWheel position={[-0.66, 0.23, -0.80]} radius={0.23} width={0.16} rimColor="#E2E8F0" />
      <LegoWheel position={[0.66, 0.23, -0.80]} radius={0.23} width={0.16} rimColor="#E2E8F0" />
    </group>
  );
}