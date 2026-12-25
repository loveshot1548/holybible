// src/metaverse/LegoVehicles.js
// Collector-Grade Sculpted LEGO Speed Champions & Winter Village 3D Vehicles (Zero Boxy Stacks!)
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { getBeveledLegoStudGeo, getAbsMicroRoughnessTexture } from './LegoBrickCore';
import { LegoGiftBox, LegoChristmasWreath } from './LegoChristmasPack';

const ABS_GLOSS = {
  roughness: 0.125,
  metalness: 0.02,
  ior: 1.54,
  clearcoat: 0.96,
  clearcoatRoughness: 0.065,
  envMapIntensity: 1.35,
  get roughnessMap() { return getAbsMicroRoughnessTexture(); }
};

const ABS_CARBON = {
  roughness: 0.24,
  metalness: 0.14,
  ior: 1.52,
  clearcoat: 0.72,
  clearcoatRoughness: 0.16
};

const CHROME_METAL = {
  color: '#E2E8F0',
  roughness: 0.12,
  metalness: 0.90,
  clearcoat: 0.95,
  envMapIntensity: 1.6
};

const GLASS_CANOPY = {
  color: '#7DD3FC',
  transparent: true,
  opacity: 0.44,
  roughness: 0.03,
  metalness: 0.05,
  ior: 1.58,
  clearcoat: 1.0,
  clearcoatRoughness: 0.02,
  envMapIntensity: 1.7,
  depthWrite: false
};

const LEGO_WHEEL_ARCH_GEO = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.34, 0);
  s.lineTo(-0.24, 0);
  s.absarc(0, 0.02, 0.24, Math.PI, 0, true);
  s.lineTo(0.34, 0);
  s.lineTo(0.32, 0.24);
  s.quadraticCurveTo(0.22, 0.34, 0, 0.35);
  s.quadraticCurveTo(-0.22, 0.34, -0.32, 0.24);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 20
  });
  geo.translate(0, 0, -0.08);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
})();

const SUPERCAR_BODY_GEO = (() => {
  const s = new THREE.Shape();
  s.moveTo(-1.14, 0.16);
  s.lineTo(1.12, 0.15);
  s.quadraticCurveTo(1.22, 0.22, 1.14, 0.34);
  s.quadraticCurveTo(0.86, 0.45, 0.44, 0.48);
  s.lineTo(-0.52, 0.50);
  s.quadraticCurveTo(-0.92, 0.50, -1.14, 0.42);
  s.lineTo(-1.18, 0.24);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.94,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.028,
    bevelSegments: 4,
    curveSegments: 18
  });
  geo.translate(0, 0, -0.47);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
})();

const SUPERCAR_CANOPY_GEO = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.62, 0);
  s.lineTo(0.48, 0);
  s.quadraticCurveTo(0.24, 0.28, 0.06, 0.30);
  s.lineTo(-0.28, 0.30);
  s.quadraticCurveTo(-0.50, 0.24, -0.62, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 4,
    curveSegments: 18
  });
  geo.translate(0, 0, -0.39);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
})();

const SEDAN_BODY_GEO = (() => {
  const s = new THREE.Shape();
  s.moveTo(-1.26, 0.20);
  s.lineTo(1.26, 0.20);
  s.quadraticCurveTo(1.34, 0.34, 1.24, 0.52);
  s.quadraticCurveTo(0.95, 0.60, 0.56, 0.62);
  s.lineTo(-0.76, 0.62);
  s.quadraticCurveTo(-1.14, 0.60, -1.28, 0.50);
  s.lineTo(-1.30, 0.28);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.12,
    bevelEnabled: true,
    bevelThickness: 0.038,
    bevelSize: 0.030,
    bevelSegments: 4,
    curveSegments: 16
  });
  geo.translate(0, 0, -0.56);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
})();

const SEDAN_CABIN_GEO = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.72, 0);
  s.lineTo(0.60, 0);
  s.quadraticCurveTo(0.38, 0.34, 0.22, 0.37);
  s.lineTo(-0.34, 0.37);
  s.quadraticCurveTo(-0.56, 0.32, -0.72, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.96,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 16
  });
  geo.translate(0, 0, -0.48);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
})();

function CollectorLegoWheel({ position = [0, 0, 0], radius = 0.22, width = 0.17, rimColor = '#E2E8F0', caliperColor = '#EF4444', spinRef }) {
  return (
    <group position={position}>
      <mesh position={[position[0] > 0 ? -0.02 : 0.02, radius * 0.24, radius * 0.22]}>
        <boxGeometry args={[width * 0.65, radius * 0.36, radius * 0.28]} />
        <meshPhysicalMaterial color={caliperColor} roughness={0.22} metalness={0.3} clearcoat={0.8} />
      </mesh>
      <group ref={spinRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[radius, radius, width * 0.86, 24]} />
          <meshStandardMaterial color="#18181B" roughness={0.82} metalness={0.05} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[radius * 0.80, radius * 0.22, 10, 22]} />
          <meshStandardMaterial color="#1F2227" roughness={0.80} metalness={0.05} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.64, radius * 0.64, width + 0.008, 20]} />
          <meshPhysicalMaterial color={rimColor} roughness={0.14} metalness={0.85} clearcoat={0.95} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.50, radius * 0.50, width + 0.016, 18]} />
          <meshStandardMaterial color="#0F172A" roughness={0.45} metalness={0.4} />
        </mesh>
        {[0, 1, 2, 3, 4].map((si) => (
          <mesh key={si} rotation={[(si / 5) * Math.PI * 2, 0, 0]}>
            <boxGeometry args={[width + 0.022, radius * 0.58, 0.028]} />
            <meshPhysicalMaterial color={rimColor} roughness={0.14} metalness={0.88} clearcoat={0.9} />
          </mesh>
        ))}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.18, radius * 0.18, width + 0.032, 12]} />
          <meshPhysicalMaterial color={caliperColor} roughness={0.2} metalness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

function VehicleCockpitInterior({ y = 0.44, z = -0.05, seatColor = '#991B1B', scale = 1.0 }) {
  return (
    <group position={[0, y, z]} scale={[scale, scale, scale]}>
      <RoundedBox args={[0.68, 0.14, 0.16]} position={[0, 0.08, 0.30]} radius={0.025}>
        <meshStandardMaterial color="#18181B" roughness={0.45} />
      </RoundedBox>
      <group position={[-0.16, 0.16, 0.20]} rotation={[0.45, 0, 0]}>
        <mesh><torusGeometry args={[0.075, 0.016, 8, 16]} /><meshStandardMaterial color="#111827" roughness={0.4} /></mesh>
        <mesh><cylinderGeometry args={[0.02, 0.02, 0.08, 8]} /><meshStandardMaterial color="#94A3B8" metalness={0.7} /></mesh>
      </group>
      {[-0.17, 0.17].map((sx, i) => (
        <group key={i} position={[sx, 0.04, -0.08]}>
          <RoundedBox args={[0.24, 0.07, 0.24]} radius={0.02}><meshStandardMaterial color={seatColor} roughness={0.5} /></RoundedBox>
          <RoundedBox args={[0.24, 0.28, 0.07]} position={[0, 0.14, -0.10]} rotation={[-0.18, 0, 0]} radius={0.02}><meshStandardMaterial color={seatColor} roughness={0.5} /></RoundedBox>
        </group>
      ))}
    </group>
  );
}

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
    [wFL, wFR, wRL, wRR].forEach((r) => { if (r.current) r.current.rotation.x += rot; });
  });

  return (
    <group scale={[scale, scale, scale]}>
      <RoundedBox args={[1.08, 0.09, 2.34]} position={[0, 0.15, 0]} radius={0.025} castShadow receiveShadow>
        <meshPhysicalMaterial color={accentColor} {...ABS_CARBON} />
      </RoundedBox>
      <RoundedBox args={[1.18, 0.05, 0.24]} position={[0, 0.13, 1.15]} radius={0.02} castShadow>
        <meshPhysicalMaterial color={stripeColor} {...ABS_GLOSS} />
      </RoundedBox>
      <mesh geometry={SUPERCAR_BODY_GEO} castShadow receiveShadow>
        <meshPhysicalMaterial color={primaryColor} {...ABS_GLOSS} />
      </mesh>
      <RoundedBox args={[0.22, 0.03, 2.18]} position={[0, 0.49, 0.02]} radius={0.01}>
        <meshPhysicalMaterial color={stripeColor} {...ABS_GLOSS} />
      </RoundedBox>
      {[[-0.50, 0.72], [0.50, 0.72], [-0.50, -0.72], [0.50, -0.72]].map(([fx, fz], idx) => (
        <mesh key={idx} geometry={LEGO_WHEEL_ARCH_GEO} position={[fx, 0.19, fz]} castShadow>
          <meshPhysicalMaterial color={primaryColor} {...ABS_GLOSS} />
        </mesh>
      ))}
      {[-0.54, 0.54].map((sx, i) => (
        <group key={i}>
          <RoundedBox args={[0.10, 0.18, 0.52]} position={[sx, 0.34, -0.22]} radius={0.03} castShadow>
            <meshPhysicalMaterial color={accentColor} {...ABS_CARBON} />
          </RoundedBox>
          <RoundedBox args={[0.14, 0.06, 0.08]} position={[sx * 1.06, 0.54, 0.28]} rotation={[0, sx > 0 ? -0.2 : 0.2, 0]} radius={0.02} castShadow>
            <meshPhysicalMaterial color={primaryColor} {...ABS_GLOSS} />
          </RoundedBox>
        </group>
      ))}
      <VehicleCockpitInterior y={0.44} z={-0.02} seatColor={stripeColor} scale={0.92} />
      <mesh geometry={SUPERCAR_CANOPY_GEO} position={[0, 0.46, -0.02]} castShadow>
        <meshPhysicalMaterial {...GLASS_CANOPY} />
      </mesh>
      <RoundedBox args={[0.72, 0.05, 0.48]} position={[0, 0.76, -0.08]} radius={0.02} castShadow>
        <meshPhysicalMaterial color={accentColor} {...ABS_CARBON} />
      </RoundedBox>
      {[-0.16, 0.16].map((sx, i) =>
        [-0.20, 0.04].map((sz, j) => (
          <mesh key={`sc_s_${i}_${j}`} position={[sx, 0.785, sz]} castShadow>
            <primitive object={getBeveledLegoStudGeo()} attach="geometry" />
            <meshPhysicalMaterial color={accentColor} {...ABS_CARBON} />
          </mesh>
        ))
      )}
      <RoundedBox args={[0.56, 0.08, 0.48]} position={[0, 0.49, -0.78]} radius={0.02}>
        <meshPhysicalMaterial color="#18181B" {...ABS_CARBON} />
      </RoundedBox>
      {[-0.13, 0.13].map((ex, i) =>
        [-0.64, -0.78, -0.92].map((ez, j) => (
          <mesh key={`v8_${i}_${j}`} position={[ex, 0.54, ez]}>
            <cylinderGeometry args={[0.045, 0.045, 0.06, 12]} />
            <meshPhysicalMaterial color="#D4A037" metalness={0.85} roughness={0.18} />
          </mesh>
        ))
      )}
      {[-0.30, 0.30].map((wx, i) => (
        <RoundedBox key={i} args={[0.045, 0.26, 0.12]} position={[wx, 0.58, -1.04]} rotation={[-0.18, 0, 0]} radius={0.01} castShadow>
          <meshPhysicalMaterial color={accentColor} {...ABS_CARBON} />
        </RoundedBox>
      ))}
      <RoundedBox args={[1.18, 0.045, 0.24]} position={[0, 0.72, -1.09]} rotation={[-0.12, 0, 0]} radius={0.02} castShadow>
        <meshPhysicalMaterial color={stripeColor} {...ABS_GLOSS} />
      </RoundedBox>
      {[-0.59, 0.59].map((wx, i) => (
        <RoundedBox key={i} args={[0.03, 0.14, 0.28]} position={[wx, 0.71, -1.08]} radius={0.01}>
          <meshPhysicalMaterial color={accentColor} {...ABS_CARBON} />
        </RoundedBox>
      ))}
      {[-0.35, 0.35].map((lx, i) => (
        <RoundedBox key={i} args={[0.24, 0.08, 0.06]} position={[lx, 0.35, 1.16]} rotation={[0.3, 0, 0]} radius={0.02}>
          <meshPhysicalMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.8} transparent opacity={0.86} clearcoat={1} />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.92, 0.07, 0.05]} position={[0, 0.38, -1.16]} radius={0.02}>
        <meshPhysicalMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={2.0} transparent opacity={0.88} clearcoat={1} />
      </RoundedBox>
      {[-0.22, -0.10, 0.10, 0.22].map((ex, i) => (
        <mesh key={i} position={[ex, 0.18, -1.19]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.038, 0.038, 0.10, 12]} />
          <meshPhysicalMaterial {...CHROME_METAL} />
        </mesh>
      ))}
      <CollectorLegoWheel position={[-0.56, 0.21, 0.72]} radius={0.21} width={0.17} rimColor="#E2E8F0" caliperColor={stripeColor} spinRef={wFL} />
      <CollectorLegoWheel position={[0.56, 0.21, 0.72]} radius={0.21} width={0.17} rimColor="#E2E8F0" caliperColor={stripeColor} spinRef={wFR} />
      <CollectorLegoWheel position={[-0.56, 0.21, -0.72]} radius={0.21} width={0.19} rimColor="#E2E8F0" caliperColor={stripeColor} spinRef={wRL} />
      <CollectorLegoWheel position={[0.56, 0.21, -0.72]} radius={0.21} width={0.19} rimColor="#E2E8F0" caliperColor={stripeColor} spinRef={wRR} />
    </group>
  );
}

export function LegoCitySUV({ bodyColor = '#F4F6F8', trimColor = '#1E293B', christmasRoof = true, scale = 1.0 }) {
  return (
    <group scale={[scale, scale, scale]}>
      <RoundedBox args={[1.38, 0.14, 2.72]} position={[0, 0.24, 0]} radius={0.03} castShadow receiveShadow>
        <meshPhysicalMaterial color={trimColor} {...ABS_CARBON} />
      </RoundedBox>
      <RoundedBox args={[1.28, 0.38, 2.60]} position={[0, 0.48, 0]} radius={0.06} castShadow receiveShadow>
        <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
      </RoundedBox>
      {[[-0.64, 0.84], [0.64, 0.84], [-0.64, -0.84], [0.64, -0.84]].map(([fx, fz], idx) => (
        <mesh key={idx} geometry={LEGO_WHEEL_ARCH_GEO} position={[fx, 0.24, fz]} scale={[1.15, 1.15, 1.18]} castShadow>
          <meshPhysicalMaterial color={trimColor} {...ABS_CARBON} />
        </mesh>
      ))}
      <RoundedBox args={[1.18, 0.12, 0.78]} position={[0, 0.68, 0.84]} rotation={[0.08, 0, 0]} radius={0.04} castShadow>
        <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
      </RoundedBox>
      <RoundedBox args={[0.74, 0.18, 0.08]} position={[0, 0.50, 1.32]} radius={0.025}><meshPhysicalMaterial color="#18181B" {...ABS_CARBON} /></RoundedBox>
      {[-0.24, -0.08, 0.08, 0.24].map((gx, i) => (
        <mesh key={i} position={[gx, 0.50, 1.37]}><cylinderGeometry args={[0.018, 0.018, 0.16, 8]} /><meshPhysicalMaterial {...CHROME_METAL} /></mesh>
      ))}
      <mesh position={[0, 0.34, 1.40]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.032, 0.032, 0.92, 12]} /><meshPhysicalMaterial {...CHROME_METAL} /></mesh>
      {[-0.48, 0.48].map((lx, i) => (
        <mesh key={i} position={[lx, 0.52, 1.31]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.10, 0.10, 0.05, 16]} />
          <meshPhysicalMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.6} transparent opacity={0.88} clearcoat={1} />
        </mesh>
      ))}
      {[-0.72, 0.72].map((mx, i) => (
        <RoundedBox key={i} args={[0.14, 0.10, 0.08]} position={[mx, 0.76, 0.38]} radius={0.02} castShadow>
          <meshPhysicalMaterial color={trimColor} {...ABS_CARBON} />
        </RoundedBox>
      ))}
      <VehicleCockpitInterior y={0.62} z={-0.02} seatColor="#7C4728" scale={1.12} />
      <RoundedBox args={[1.18, 0.42, 1.56]} position={[0, 0.86, -0.22]} radius={0.05} castShadow>
        <meshPhysicalMaterial {...GLASS_CANOPY} />
      </RoundedBox>
      {[[-0.57, 0.50], [0.57, 0.50], [-0.57, -0.22], [0.57, -0.22], [-0.57, -0.96], [0.57, -0.96]].map(([px, pz], i) => (
        <RoundedBox key={i} args={[0.08, 0.44, 0.08]} position={[px, 0.86, pz]} radius={0.015}>
          <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
        </RoundedBox>
      ))}
      <RoundedBox args={[1.22, 0.09, 1.54]} position={[0, 1.10, -0.22]} radius={0.035} castShadow>
        <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
      </RoundedBox>
      {[-0.52, 0.52].map((rx, i) => (
        <RoundedBox key={i} args={[0.055, 0.07, 1.32]} position={[rx, 1.18, -0.22]} radius={0.02}>
          <meshPhysicalMaterial {...CHROME_METAL} />
        </RoundedBox>
      ))}
      {christmasRoof && (
        <group position={[0, 1.24, -0.24]}>
          <group position={[-0.14, 0.14, 0.06]} rotation={[Math.PI / 2, 0, 0.08]}>
            <mesh position={[0, -0.34, 0]}><cylinderGeometry args={[0.06, 0.07, 0.22, 10]} /><meshPhysicalMaterial color="#582A12" {...ABS_GLOSS} /></mesh>
            <mesh position={[0, -0.05, 0]} castShadow><coneGeometry args={[0.28, 0.46, 12]} /><meshPhysicalMaterial color="#1B5E32" {...ABS_GLOSS} /></mesh>
            <mesh position={[0, 0.24, 0]} castShadow><coneGeometry args={[0.21, 0.38, 12]} /><meshPhysicalMaterial color="#237841" {...ABS_GLOSS} /></mesh>
            <mesh position={[0, 0.48, 0]} castShadow><coneGeometry args={[0.13, 0.28, 12]} /><meshPhysicalMaterial color="#1B5E32" {...ABS_GLOSS} /></mesh>
          </group>
          <LegoGiftBox position={[0.28, -0.04, -0.26]} rotationY={0.2} boxColor="#C91A09" ribbonColor="#F2CD37" size={[0.30, 0.24, 0.30]} />
          <LegoGiftBox position={[0.26, -0.04, 0.16]} rotationY={-0.3} boxColor="#0055BF" ribbonColor="#F8FAFC" size={[0.26, 0.22, 0.26]} />
        </group>
      )}
      <mesh position={[0, 0.64, -1.36]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.16, 20]} />
        <meshPhysicalMaterial color={trimColor} {...ABS_CARBON} />
      </mesh>
      <mesh position={[0, 0.64, -1.45]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.03, 16]} />
        <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
      </mesh>
      {[-0.50, 0.50].map((tx, i) => (
        <RoundedBox key={i} args={[0.18, 0.18, 0.05]} position={[tx, 0.54, -1.31]} radius={0.02}>
          <meshPhysicalMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.6} transparent opacity={0.88} />
        </RoundedBox>
      ))}
      <CollectorLegoWheel position={[-0.70, 0.27, 0.84]} radius={0.27} width={0.19} rimColor="#E2E8F0" caliperColor="#F59E0B" />
      <CollectorLegoWheel position={[0.70, 0.27, 0.84]} radius={0.27} width={0.19} rimColor="#E2E8F0" caliperColor="#F59E0B" />
      <CollectorLegoWheel position={[-0.70, 0.27, -0.84]} radius={0.27} width={0.19} rimColor="#E2E8F0" caliperColor="#F59E0B" />
      <CollectorLegoWheel position={[0.70, 0.27, -0.84]} radius={0.27} width={0.19} rimColor="#E2E8F0" caliperColor="#F59E0B" />
    </group>
  );
}

export function LegoCitySedan({
  bodyColor = '#38BDF8',
  trimColor = '#1E293B',
  isTaxi = false,
  christmasWreath = true,
  isMoving = false,
  speed = 3.2,
  scale = 1.0
}) {
  const wFL = useRef();
  const wFR = useRef();
  const wRL = useRef();
  const wRR = useRef();

  useFrame((_, delta) => {
    if (!isMoving) return;
    const rot = delta * speed * 4.0;
    [wFL, wFR, wRL, wRR].forEach((r) => { if (r.current) r.current.rotation.x += rot; });
  });

  return (
    <group scale={[scale, scale, scale]}>
      <RoundedBox args={[1.24, 0.11, 2.64]} position={[0, 0.20, 0]} radius={0.025} castShadow receiveShadow>
        <meshPhysicalMaterial color={trimColor} {...ABS_CARBON} />
      </RoundedBox>
      <mesh geometry={SEDAN_BODY_GEO} castShadow receiveShadow>
        <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
      </mesh>
      {[[-0.60, 0.80], [0.60, 0.80], [-0.60, -0.80], [0.60, -0.80]].map(([fx, fz], idx) => (
        <mesh key={idx} geometry={LEGO_WHEEL_ARCH_GEO} position={[fx, 0.22, fz]} scale={[1.05, 1.05, 1.08]} castShadow>
          <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
        </mesh>
      ))}
      <VehicleCockpitInterior y={0.56} z={-0.06} seatColor="#1E293B" scale={1.04} />
      <mesh geometry={SEDAN_CABIN_GEO} position={[0, 0.60, -0.06]} castShadow>
        <meshPhysicalMaterial {...GLASS_CANOPY} />
      </mesh>
      {isTaxi ? (
        <RoundedBox args={[0.42, 0.14, 0.20]} position={[0, 1.04, -0.06]} radius={0.03} castShadow>
          <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={1.6} />
        </RoundedBox>
      ) : (
        [-0.20, 0.20].map((sx, i) =>
          [-0.24, 0.12].map((sz, j) => (
            <mesh key={`sd_s_${i}_${j}`} position={[sx, 0.99, sz]} castShadow>
              <primitive object={getBeveledLegoStudGeo()} attach="geometry" />
              <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
            </mesh>
          ))
        )
      )}
      {[-0.66, 0.66].map((mx, i) => (
        <RoundedBox key={i} args={[0.13, 0.08, 0.07]} position={[mx, 0.66, 0.34]} radius={0.02} castShadow>
          <meshPhysicalMaterial color={bodyColor} {...ABS_GLOSS} />
        </RoundedBox>
      ))}
      <RoundedBox args={[1.22, 0.10, 0.10]} position={[0, 0.26, 1.32]} radius={0.03}><meshPhysicalMaterial {...CHROME_METAL} /></RoundedBox>
      <RoundedBox args={[0.56, 0.14, 0.05]} position={[0, 0.44, 1.31]} radius={0.02}><meshPhysicalMaterial color="#18181B" {...ABS_CARBON} /></RoundedBox>
      {christmasWreath && <LegoChristmasWreath position={[0, 0.44, 1.35]} scale={0.44} />}
      {[-0.45, 0.45].map((lx, i) => (
        <mesh key={i} position={[lx, 0.46, 1.30]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} />
          <meshPhysicalMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.6} transparent opacity={0.88} />
        </mesh>
      ))}
      {[-0.45, 0.45].map((tx, i) => (
        <RoundedBox key={i} args={[0.24, 0.10, 0.05]} position={[tx, 0.46, -1.30]} radius={0.02}>
          <meshPhysicalMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.8} transparent opacity={0.88} />
        </RoundedBox>
      ))}
      <CollectorLegoWheel position={[-0.65, 0.23, 0.80]} radius={0.23} width={0.16} rimColor="#E2E8F0" caliperColor="#0284C7" spinRef={wFL} />
      <CollectorLegoWheel position={[0.65, 0.23, 0.80]} radius={0.23} width={0.16} rimColor="#E2E8F0" caliperColor="#0284C7" spinRef={wFR} />
      <CollectorLegoWheel position={[-0.65, 0.23, -0.80]} radius={0.23} width={0.16} rimColor="#E2E8F0" caliperColor="#0284C7" spinRef={wRL} />
      <CollectorLegoWheel position={[0.65, 0.23, -0.80]} radius={0.23} width={0.16} rimColor="#E2E8F0" caliperColor="#0284C7" spinRef={wRR} />
    </group>
  );
}

export function LegoChristmasExpressTruck({ isMoving = false, speed = 3.2, scale = 1.0 }) {
  const wFL = useRef();
  const wFR = useRef();
  const wRL = useRef();
  const wRR = useRef();

  useFrame((_, delta) => {
    if (!isMoving) return;
    const rot = delta * speed * 3.8;
    [wFL, wFR, wRL, wRR].forEach((r) => { if (r.current) r.current.rotation.x += rot; });
  });

  return (
    <group scale={[scale, scale, scale]}>
      <RoundedBox args={[1.32, 0.14, 2.84]} position={[0, 0.24, 0]} radius={0.03} castShadow receiveShadow>
        <meshPhysicalMaterial color="#18181B" {...ABS_CARBON} />
      </RoundedBox>
      <RoundedBox args={[0.96, 0.42, 0.92]} position={[0, 0.50, 0.86]} radius={0.10} castShadow>
        <meshPhysicalMaterial color="#C91A09" {...ABS_GLOSS} />
      </RoundedBox>
      {[[-0.60, 0.88], [0.60, 0.88], [-0.60, -0.82], [0.60, -0.82]].map(([fx, fz], idx) => (
        <mesh key={idx} geometry={LEGO_WHEEL_ARCH_GEO} position={[fx, 0.24, fz]} scale={[1.18, 1.18, 1.18]} castShadow>
          <meshPhysicalMaterial color="#C91A09" {...ABS_GLOSS} />
        </mesh>
      ))}
      <RoundedBox args={[1.26, 0.12, 0.12]} position={[0, 0.28, 1.44]} radius={0.03}><meshPhysicalMaterial {...CHROME_METAL} /></RoundedBox>
      <RoundedBox args={[0.56, 0.34, 0.08]} position={[0, 0.50, 1.34]} radius={0.04}><meshPhysicalMaterial {...CHROME_METAL} /></RoundedBox>
      <LegoChristmasWreath position={[0, 0.52, 1.40]} scale={0.48} />
      {[-0.46, 0.46].map((lx, i) => (
        <group key={i} position={[lx, 0.50, 1.32]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.105, 0.105, 0.10, 16]} /><meshPhysicalMaterial {...CHROME_METAL} /></mesh>
          <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.085, 0.085, 0.02, 16]} /><meshPhysicalMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={2.0} /></mesh>
        </group>
      ))}
      <RoundedBox args={[1.20, 0.38, 0.82]} position={[0, 0.50, 0.06]} radius={0.05} castShadow><meshPhysicalMaterial color="#C91A09" {...ABS_GLOSS} /></RoundedBox>
      <VehicleCockpitInterior y={0.62} z={0.06} seatColor="#582A12" scale={1.02} />
      <RoundedBox args={[1.12, 0.38, 0.74]} position={[0, 0.88, 0.06]} radius={0.05} castShadow><meshPhysicalMaterial {...GLASS_CANOPY} /></RoundedBox>
      <RoundedBox args={[1.18, 0.10, 0.80]} position={[0, 1.11, 0.06]} radius={0.04} castShadow><meshPhysicalMaterial color="#F4F8FC" roughness={0.22} clearcoat={0.78} /></RoundedBox>
      <RoundedBox args={[1.22, 0.34, 1.06]} position={[0, 0.48, -0.88]} radius={0.04} castShadow><meshPhysicalMaterial color="#C91A09" {...ABS_GLOSS} /></RoundedBox>
      {[-0.58, 0.58].map((rx, i) => (
        <group key={i} position={[rx, 0.72, -0.88]}>
          <RoundedBox args={[0.06, 0.08, 1.04]} position={[0, 0.10, 0]} radius={0.015}><meshPhysicalMaterial color="#9A592A" {...ABS_GLOSS} /></RoundedBox>
          <RoundedBox args={[0.06, 0.08, 1.04]} position={[0, -0.02, 0]} radius={0.015}><meshPhysicalMaterial color="#7C4728" {...ABS_GLOSS} /></RoundedBox>
        </group>
      ))}
      <group position={[0, 0.65, -0.92]}>
        <mesh position={[0, 0.24, 0.12]} castShadow><coneGeometry args={[0.42, 0.52, 14]} /><meshPhysicalMaterial color="#1B5E32" {...ABS_GLOSS} /></mesh>
        <mesh position={[0, 0.58, 0.12]} castShadow><coneGeometry args={[0.32, 0.46, 14]} /><meshPhysicalMaterial color="#237841" {...ABS_GLOSS} /></mesh>
        <mesh position={[0, 0.88, 0.12]} castShadow><coneGeometry args={[0.20, 0.38, 14]} /><meshPhysicalMaterial color="#1B5E32" {...ABS_GLOSS} /></mesh>
        <mesh position={[0, 1.12, 0.12]}><octahedronGeometry args={[0.10, 0]} /><meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={2.0} /></mesh>
        <LegoGiftBox position={[-0.28, 0, -0.26]} rotationY={0.2} boxColor="#0055BF" ribbonColor="#F2CD37" size={[0.34, 0.28, 0.34]} />
        <LegoGiftBox position={[0.26, 0, -0.24]} rotationY={-0.3} boxColor="#F2CD37" ribbonColor="#C91A09" size={[0.32, 0.32, 0.32]} />
      </group>
      <CollectorLegoWheel position={[-0.68, 0.26, 0.88]} radius={0.26} width={0.18} rimColor="#F8FAFC" caliperColor="#D4A037" spinRef={wFL} />
      <CollectorLegoWheel position={[0.68, 0.26, 0.88]} radius={0.26} width={0.18} rimColor="#F8FAFC" caliperColor="#D4A037" spinRef={wFR} />
      <CollectorLegoWheel position={[-0.68, 0.26, -0.82]} radius={0.26} width={0.18} rimColor="#F8FAFC" caliperColor="#D4A037" spinRef={wRL} />
      <CollectorLegoWheel position={[0.68, 0.26, -0.82]} radius={0.26} width={0.18} rimColor="#F8FAFC" caliperColor="#D4A037" spinRef={wRR} />
    </group>
  );
}
