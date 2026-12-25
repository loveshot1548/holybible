// src/metaverse/StairwellCore3D.js (LEGO Modular Stairwell Core · Mobile Optimized)
import React, { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { LegoStudGrid } from '../pages/VirtualChurchLobby';
import { getAbsMicroRoughnessTexture } from './LegoBrickCore';
import { LegoChristmasWreath, LegoGarlandString } from './LegoChristmasPack';

const ABS_WALL = { roughness: 0.16, metalness: 0.0, ior: 1.54, clearcoat: 0.86, clearcoatRoughness: 0.11 };

export default function StairwellCore3D({
  position = [-3.0, 0, -3.2],
  onClickStairs,
  onClickExtinguisher
}) {
  // 벽면 상단 & 계단참 외곽 단일 드로우콜 레고 스터드
  const wallTopStuds = useMemo(() => {
    const pts = [];
    for (let z = -1.5; z <= 1.1; z += 0.36) pts.push([-1.18, 2.64, z]);
    for (let x = -0.95; x <= 0.95; x += 0.36) pts.push([x, 2.64, 1.22]);
    return pts;
  }, []);

  const stairStuds = useMemo(() => {
    const pts = [];
    for (let idx = 0; idx < 7; idx++) {
      const sz = -0.6 - idx * 0.28;
      const sy = idx * 0.16 + 0.20;
      pts.push([-0.74, sy, sz], [0.74, sy, sz]);
    }
    return pts;
  }, []);

  return (
    <group position={position}>
      {/* 1. 유광 블랙 레고 모듈러 베이스 & 라이트 그레이 계단참 타일 */}
      <RoundedBox args={[2.56, 0.14, 2.56]} position={[0, -0.09, 0]} radius={0.025} receiveShadow>
        <meshStandardMaterial color="#18181B" roughness={0.22} metalness={0.12} />
      </RoundedBox>
      <RoundedBox args={[2.36, 0.08, 2.36]} position={[0, -0.01, 0]} radius={0.02} receiveShadow>
        <meshPhysicalMaterial color="#E2E8F0" {...ABS_WALL} roughnessMap={getAbsMicroRoughnessTexture()} />
      </RoundedBox>
      <RoundedBox args={[0.08, 0.14, 2.36]} position={[-1.14, 0.07, 0]} radius={0.015}>
        <meshStandardMaterial color="#27272A" roughness={0.2} />
      </RoundedBox>
      <RoundedBox args={[2.36, 0.14, 0.08]} position={[0, 0.07, 1.14]} radius={0.015}>
        <meshStandardMaterial color="#27272A" roughness={0.2} />
      </RoundedBox>

      {/* 2. 투톤 레고 브릭 계단 7단 + 골드 논슬립 타일 */}
      {Array.from({ length: 7 }).map((_, idx) => {
        const sz = -0.6 - idx * 0.28;
        const sy = idx * 0.16;
        return (
          <group
            key={idx}
            position={[0, sy, sz]}
            onClick={(e) => {
              e.stopPropagation();
              if (onClickStairs) onClickStairs();
            }}
          >
            <RoundedBox args={[1.76, 0.16, 0.06]} position={[0, 0.08, 0.12]} radius={0.012} castShadow>
              <meshStandardMaterial color="#1E293B" roughness={0.2} />
            </RoundedBox>
            <RoundedBox args={[1.82, 0.055, 0.30]} position={[0, 0.16, 0]} radius={0.015} receiveShadow castShadow>
              <meshPhysicalMaterial color="#CBD5E1" {...ABS_WALL} />
            </RoundedBox>
            {/* 황금 브릭 논슬립 스트립 */}
            <RoundedBox args={[1.32, 0.014, 0.032]} position={[0, 0.192, 0.095]} radius={0.004}>
              <meshStandardMaterial color="#FACC15" metalness={0.5} roughness={0.18} />
            </RoundedBox>
          </group>
        );
      })}

      {/* 3. 실버 브릭 난간 기둥 & 브라운 레고 바 핸드레일 */}
      {Array.from({ length: 6 }).map((_, rIdx) => (
        <group key={rIdx} position={[0.84, 0.45 + rIdx * 0.16, -0.6 - rIdx * 0.28]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.76, 10]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.65} roughness={0.18} />
          </mesh>
          <mesh position={[0, -0.36, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.06, 8]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.2} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.84, 1.26, -1.35]} rotation={[Math.PI / 2 + 0.5, 0, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.042, 2.12, 16]} />
        <meshPhysicalMaterial color="#78350F" roughness={0.16} clearcoat={0.88} />
      </mesh>
      <LegoChristmasWreath position={[0.45, 2.05, 1.12]} rotation={[0, Math.PI, 0]} scale={0.56} />
      <LegoGarlandString start={[-1.08, 2.38, -1.4]} end={[-1.08, 2.38, 1.0]} sag={0.16} bulbs={7} />

      {/* 4. 블랙 레고 프레임 격자 투명 채광창 */}
      <group position={[0.1, 1.9, -2.55]}>
        <mesh>
          <boxGeometry args={[1.85, 2.1, 0.04]} />
          <meshStandardMaterial color="#BAE6FD" emissive="#38BDF8" emissiveIntensity={0.14} transparent opacity={0.44} roughness={0.08} />
        </mesh>
        {[-0.85, -0.28, 0.28, 0.85].map((fx, i) => (
          <RoundedBox key={`v_${i}`} args={[0.07, 2.14, 0.08]} position={[fx, 0, 0.02]} radius={0.01}>
            <meshStandardMaterial color="#18181B" roughness={0.2} />
          </RoundedBox>
        ))}
        {[-0.95, -0.3, 0.35, 0.95].map((fy, i) => (
          <RoundedBox key={`h_${i}`} args={[1.90, 0.07, 0.08]} position={[0, fy, 0.02]} radius={0.01}>
            <meshStandardMaterial color="#18181B" roughness={0.2} />
          </RoundedBox>
        ))}
      </group>

      {/* 5. 좌측 화이트 레고 브릭 벽 & 슬릿창 & 녹색 LED 비상구 브릭 */}
      <RoundedBox args={[0.16, 2.6, 2.8]} position={[-1.18, 1.3, -0.2]} radius={0.02} castShadow receiveShadow>
        <meshPhysicalMaterial color="#F8FAFC" {...ABS_WALL} />
      </RoundedBox>
      <group position={[-1.09, 1.55, -0.9]}>
        <mesh><boxGeometry args={[0.05, 1.45, 0.42]} /><meshStandardMaterial color="#7DD3FC" transparent opacity={0.55} roughness={0.08} /></mesh>
        <RoundedBox args={[0.08, 0.06, 0.46]} position={[0.02, -0.35, 0]} radius={0.01}><meshStandardMaterial color="#18181B" roughness={0.2} /></RoundedBox>
      </group>

      {/* 녹색 발광 레고 EXIT 사인 */}
      <group position={[-1.08, 2.25, 0.35]} rotation={[0, Math.PI / 2, 0]}>
        <RoundedBox args={[0.40, 0.18, 0.06]} radius={0.015}><meshStandardMaterial color="#E2E8F0" roughness={0.2} /></RoundedBox>
        <mesh position={[0, 0, 0.032]}><planeGeometry args={[0.34, 0.12]} /><meshStandardMaterial color="#10B981" emissive="#059669" emissiveIntensity={1.8} /></mesh>
      </group>

      {/* 6. 후면 화이트 브릭 벽 & 매립형 실버 레고 분전반(LP-6) · 통신단자함(IDF) */}
      <RoundedBox args={[2.24, 2.6, 0.16]} position={[0, 1.3, 1.22]} radius={0.02} castShadow receiveShadow>
        <meshPhysicalMaterial color="#F1F5F9" {...ABS_WALL} />
      </RoundedBox>
      <group position={[0.45, 1.38, 1.13]}>
        <RoundedBox args={[0.56, 0.90, 0.06]} radius={0.015} castShadow><meshStandardMaterial color="#CBD5E1" metalness={0.55} roughness={0.2} /></RoundedBox>
        <RoundedBox args={[0.18, 0.06, 0.02]} position={[0, 0.34, -0.032]} radius={0.005}><meshBasicMaterial color="#1E293B" /></RoundedBox>
        <mesh position={[-0.20, 0, -0.035]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.024, 0.024, 0.02, 8]} /><meshStandardMaterial color="#475569" roughness={0.2} /></mesh>
      </group>
      <group position={[-0.25, 1.25, 1.13]}>
        <RoundedBox args={[0.42, 0.62, 0.06]} radius={0.015} castShadow><meshStandardMaterial color="#CBD5E1" metalness={0.55} roughness={0.2} /></RoundedBox>
        <RoundedBox args={[0.14, 0.05, 0.02]} position={[0, 0.22, -0.032]} radius={0.005}><meshBasicMaterial color="#0284C7" /></RoundedBox>
      </group>

      {/* 7. 코너 브릭 조립 빨간 레고 소화기 (받침대 + 원통 브릭 + 노란 띠 + 호스) */}
      <group
        position={[-0.88, 0, 0.88]}
        onClick={(e) => {
          e.stopPropagation();
          if (onClickExtinguisher) onClickExtinguisher();
        }}
      >
        <RoundedBox args={[0.30, 0.10, 0.30]} position={[0, 0.05, 0]} radius={0.02} castShadow>
          <meshStandardMaterial color="#B91C1C" roughness={0.2} />
        </RoundedBox>
        <mesh position={[0, 0.32, 0]} castShadow>
          <cylinderGeometry args={[0.10, 0.10, 0.42, 14]} />
          <meshPhysicalMaterial color="#C91A09" {...ABS_WALL} />
        </mesh>
        <mesh position={[0, 0.32, 0]}>
          <cylinderGeometry args={[0.104, 0.104, 0.12, 14]} />
          <meshStandardMaterial color="#FACC15" roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.085, 0.07, 10]} />
          <meshPhysicalMaterial color="#C91A09" {...ABS_WALL} />
        </mesh>
        <RoundedBox args={[0.05, 0.06, 0.16]} position={[0, 0.62, -0.02]} radius={0.01}>
          <meshStandardMaterial color="#18181B" roughness={0.2} />
        </RoundedBox>
        <mesh position={[0.11, 0.36, 0]} rotation={[0, 0, -0.08]} castShadow>
          <cylinderGeometry args={[0.018, 0.024, 0.34, 8]} />
          <meshStandardMaterial color="#18181B" roughness={0.22} />
        </mesh>
      </group>

      {/* ★ 단일 드로우콜 레고 스터드 */}
      <LegoStudGrid positions={wallTopStuds} color="#E2E8F0" radius={0.095} height={0.06} />
      <LegoStudGrid positions={stairStuds} color="#94A3B8" radius={0.07} height={0.045} />
    </group>
  );
}