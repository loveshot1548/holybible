// src/metaverse/LegoChristmasPack.js
// Collector-Grade LEGO Winter Village Christmas 3D Asset Suite (Smooth Curves · Trans/Opaque PBR · 60fps Instanced Snow)
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { getAbsMicroRoughnessTexture } from './LegoBrickCore';

const XMAS_ABS = {
  roughness: 0.14,
  metalness: 0.0,
  ior: 1.54,
  clearcoat: 0.92,
  clearcoatRoughness: 0.085,
  envMapIntensity: 1.25,
  get roughnessMap() { return getAbsMicroRoughnessTexture(); }
};

const XMAS_GOLD = {
  color: '#E5B43C',
  roughness: 0.16,
  metalness: 0.84,
  clearcoat: 0.95,
  clearcoatRoughness: 0.08,
  envMapIntensity: 1.5
};

const XMAS_SNOW = {
  color: '#F4F8FC',
  roughness: 0.24,
  metalness: 0.0,
  ior: 1.48,
  clearcoat: 0.72,
  clearcoatRoughness: 0.18
};

const CANDY_CANE_CURVE_GEO = (() => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(0, 0.78, 0),
    new THREE.Vector3(0.02, 0.96, 0),
    new THREE.Vector3(0.11, 1.07, 0),
    new THREE.Vector3(0.24, 1.06, 0),
    new THREE.Vector3(0.30, 0.94, 0),
    new THREE.Vector3(0.29, 0.80, 0)
  ]);
  const geo = new THREE.TubeGeometry(curve, 32, 0.055, 14, false);
  geo.computeVertexNormals();
  return geo;
})();

const BETHLEHEM_STAR_GEO = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 0.28 : 0.12;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2
  });
  geo.translate(0, 0, -0.03);
  geo.computeVertexNormals();
  return geo;
})();

const SLEIGH_RUNNER_GEO = (() => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, -0.82),
    new THREE.Vector3(0, 0.06, -0.45),
    new THREE.Vector3(0, 0.06, 0.45),
    new THREE.Vector3(0, 0.14, 0.76),
    new THREE.Vector3(0, 0.34, 0.92),
    new THREE.Vector3(0, 0.44, 0.84)
  ]);
  const geo = new THREE.TubeGeometry(curve, 28, 0.036, 10, false);
  geo.computeVertexNormals();
  return geo;
})();

const SLEIGH_HULL_GEO = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.72, 0.14);
  s.lineTo(0.62, 0.14);
  s.quadraticCurveTo(0.76, 0.36, 0.64, 0.56);
  s.quadraticCurveTo(0.42, 0.50, 0.20, 0.40);
  s.lineTo(-0.22, 0.40);
  s.quadraticCurveTo(-0.56, 0.46, -0.78, 0.72);
  s.quadraticCurveTo(-0.84, 0.42, -0.72, 0.14);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3
  });
  geo.translate(0, 0, -0.045);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
})();

export function LegoGiftBox({ position = [0, 0, 0], rotationY = 0, boxColor = '#C91A09', ribbonColor = '#F2CD37', size = [0.42, 0.36, 0.42] }) {
  const [w, h, d] = size;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <RoundedBox args={[w, h * 0.82, d]} position={[0, h * 0.41, 0]} radius={0.03} castShadow receiveShadow>
        <meshPhysicalMaterial color={boxColor} {...XMAS_ABS} />
      </RoundedBox>
      <RoundedBox args={[w + 0.04, h * 0.24, d + 0.04]} position={[0, h * 0.88, 0]} radius={0.025} castShadow>
        <meshPhysicalMaterial color={boxColor} {...XMAS_ABS} />
      </RoundedBox>
      <RoundedBox args={[w * 0.22, h * 1.02, d + 0.055]} position={[0, h * 0.51, 0]} radius={0.012}>
        <meshPhysicalMaterial color={ribbonColor} roughness={0.18} metalness={0.45} clearcoat={0.9} />
      </RoundedBox>
      <RoundedBox args={[w + 0.055, h * 1.02, d * 0.22]} position={[0, h * 0.51, 0]} radius={0.012}>
        <meshPhysicalMaterial color={ribbonColor} roughness={0.18} metalness={0.45} clearcoat={0.9} />
      </RoundedBox>
      <mesh position={[-w * 0.16, h + 0.06, 0]} rotation={[0, 0, 0.45]} castShadow>
        <torusGeometry args={[w * 0.16, 0.028, 10, 18]} />
        <meshPhysicalMaterial color={ribbonColor} roughness={0.18} metalness={0.45} clearcoat={0.9} />
      </mesh>
      <mesh position={[w * 0.16, h + 0.06, 0]} rotation={[0, 0, -0.45]} castShadow>
        <torusGeometry args={[w * 0.16, 0.028, 10, 18]} />
        <meshPhysicalMaterial color={ribbonColor} roughness={0.18} metalness={0.45} clearcoat={0.9} />
      </mesh>
      <mesh position={[0, h + 0.05, 0]}>
        <sphereGeometry args={[0.048, 12, 12]} />
        <meshPhysicalMaterial color={ribbonColor} roughness={0.16} metalness={0.5} />
      </mesh>
    </group>
  );
}

export function LegoGiftBoxCluster({ position = [0, 0, 0], scale = 1.0 }) {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <LegoGiftBox position={[-0.24, 0, 0.12]} rotationY={0.28} boxColor="#C91A09" ribbonColor="#F2CD37" size={[0.42, 0.36, 0.42]} />
      <LegoGiftBox position={[0.25, 0, 0.18]} rotationY={-0.35} boxColor="#1B5E32" ribbonColor="#E11D48" size={[0.36, 0.44, 0.36]} />
      <LegoGiftBox position={[0.02, 0, -0.24]} rotationY={0.12} boxColor="#0055BF" ribbonColor="#F8FAFC" size={[0.46, 0.30, 0.38]} />
      <LegoGiftBox position={[0.02, 0.30, -0.24]} rotationY={0.55} boxColor="#F2CD37" ribbonColor="#C91A09" size={[0.28, 0.24, 0.28]} />
    </group>
  );
}

export function LegoGiantChristmasTree({ position = [0, 0, 0], scale = 1.0, showGifts = true }) {
  const starRef = useRef();
  const lightsRef = useRef();

  const tiers = useMemo(() => [
    { y: 0.72, rBot: 1.32, rTop: 0.88, h: 0.56, leaves: 12 },
    { y: 1.24, rBot: 1.12, rTop: 0.72, h: 0.54, leaves: 11 },
    { y: 1.74, rBot: 0.92, rTop: 0.56, h: 0.50, leaves: 10 },
    { y: 2.20, rBot: 0.72, rTop: 0.40, h: 0.46, leaves: 8 },
    { y: 2.62, rBot: 0.52, rTop: 0.22, h: 0.44, leaves: 7 },
    { y: 2.98, rBot: 0.32, rTop: 0.05, h: 0.40, leaves: 6 }
  ], []);

  const ornaments = useMemo(() => {
    const colors = ['#E11D48', '#FDE047', '#38BDF8', '#F472B6', '#FB923C', '#A7F3D0'];
    const list = [];
    tiers.slice(0, 5).forEach((tr, ti) => {
      const cnt = 6 - Math.floor(ti * 0.6);
      for (let i = 0; i < cnt; i++) {
        const ang = (i / cnt) * Math.PI * 2 + ti * 0.7;
        const rad = tr.rBot * 0.92;
        list.push({
          pos: [Math.cos(ang) * rad, tr.y - 0.10, Math.sin(ang) * rad],
          color: colors[(ti * 3 + i) % colors.length],
          isTrans: (ti + i) % 2 === 0
        });
      }
    });
    return list;
  }, [tiers]);

  useFrame(({ clock }, delta) => {
    if (starRef.current) starRef.current.rotation.y += delta * 1.15;
    if (lightsRef.current) {
      const pulse = 1.25 + Math.sin(clock.elapsedTime * 3.8) * 0.45;
      lightsRef.current.children.forEach((m, idx) => {
        if (m.material && 'emissiveIntensity' in m.material) {
          m.material.emissiveIntensity = idx % 2 === 0 ? pulse : 2.3 - pulse;
        }
      });
    }
  });

  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[1.45, 1.52, 0.10, 28]} />
        <meshPhysicalMaterial color="#8C1515" {...XMAS_ABS} />
      </mesh>
      <mesh position={[0, 0.105, 0]}>
        <torusGeometry args={[1.42, 0.048, 10, 28]} />
        <meshPhysicalMaterial {...XMAS_GOLD} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.30, 0.74, 16]} />
        <meshPhysicalMaterial color="#582A12" {...XMAS_ABS} />
      </mesh>

      {tiers.map((tr, ti) => (
        <group key={ti} position={[0, tr.y, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[tr.rTop, tr.rBot, tr.h, 16]} />
            <meshPhysicalMaterial color={ti % 2 === 0 ? '#1B5E32' : '#237841'} {...XMAS_ABS} />
          </mesh>
          {Array.from({ length: tr.leaves }).map((_, li) => {
            const ang = (li / tr.leaves) * Math.PI * 2 + ti * 0.35;
            const rr = tr.rBot * 0.90;
            return (
              <group key={li} position={[Math.cos(ang) * rr, -tr.h * 0.34, Math.sin(ang) * rr]} rotation={[0, -ang, 0]}>
                <mesh castShadow>
                  <sphereGeometry args={[0.16 - ti * 0.012, 12, 10]} />
                  <meshPhysicalMaterial color="#237841" {...XMAS_ABS} />
                </mesh>
                <mesh position={[0, 0.08, 0]} scale={[1.0, 0.48, 1.0]}>
                  <sphereGeometry args={[0.13 - ti * 0.01, 10, 8]} />
                  <meshPhysicalMaterial {...XMAS_SNOW} />
                </mesh>
              </group>
            );
          })}
          <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[(tr.rBot + tr.rTop) * 0.50, 0.028, 8, 24]} />
            <meshPhysicalMaterial {...XMAS_GOLD} />
          </mesh>
        </group>
      ))}

      <group ref={lightsRef}>
        {ornaments.map((o, idx) => (
          <mesh key={idx} position={o.pos} castShadow>
            <sphereGeometry args={[0.095, 14, 14]} />
            <meshPhysicalMaterial
              color={o.color}
              emissive={o.color}
              emissiveIntensity={1.2}
              transparent={o.isTrans}
              opacity={o.isTrans ? 0.78 : 1.0}
              roughness={0.06}
              metalness={o.isTrans ? 0.05 : 0.65}
              clearcoat={1.0}
            />
          </mesh>
        ))}
      </group>

      <group ref={starRef} position={[0, 3.42, 0]}>
        <mesh geometry={BETHLEHEM_STAR_GEO} castShadow>
          <meshPhysicalMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={1.9} metalness={0.55} roughness={0.12} clearcoat={1} />
        </mesh>
      </group>
      <pointLight position={[0, 2.2, 0.4]} intensity={2.4} distance={10} color="#FFE4A0" />

      {showGifts && (
        <>
          <LegoGiftBox position={[-0.86, 0.10, 0.78]} rotationY={0.4} boxColor="#C91A09" ribbonColor="#F2CD37" size={[0.42, 0.36, 0.42]} />
          <LegoGiftBox position={[0.88, 0.10, 0.72]} rotationY={-0.3} boxColor="#0055BF" ribbonColor="#F8FAFC" size={[0.38, 0.44, 0.38]} />
          <LegoGiftBox position={[0.06, 0.10, 1.05]} rotationY={0.15} boxColor="#F2CD37" ribbonColor="#C91A09" size={[0.46, 0.30, 0.36]} />
          <LegoGiftBox position={[-0.95, 0.10, -0.58]} rotationY={0.8} boxColor="#237841" ribbonColor="#F2CD37" size={[0.40, 0.34, 0.40]} />
          <LegoGiftBox position={[0.82, 0.10, -0.68]} rotationY={-0.5} boxColor="#923978" ribbonColor="#FDE047" size={[0.36, 0.32, 0.36]} />
        </>
      )}
    </group>
  );
}

export function LegoSnowman({ position = [0, 0, 0], rotationY = 0, scale = 1.0 }) {
  const bobRef = useRef();
  useFrame(({ clock }) => {
    if (bobRef.current) bobRef.current.rotation.z = Math.sin(clock.elapsedTime * 2.2 + position[0]) * 0.04;
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <group ref={bobRef}>
        <mesh position={[0, 0.34, 0]} scale={[1.0, 0.92, 1.0]} castShadow receiveShadow>
          <sphereGeometry args={[0.38, 22, 18]} />
          <meshPhysicalMaterial {...XMAS_SNOW} />
        </mesh>
        <mesh position={[0, 0.80, 0]} scale={[1.0, 0.94, 1.0]} castShadow>
          <sphereGeometry args={[0.28, 20, 16]} />
          <meshPhysicalMaterial {...XMAS_SNOW} />
        </mesh>
        {[0.70, 0.80, 0.90].map((by, i) => (
          <mesh key={i} position={[0, by, 0.27]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.03, 12]} />
            <meshPhysicalMaterial color="#18181B" {...XMAS_ABS} />
          </mesh>
        ))}
        <mesh position={[0, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.21, 0.055, 12, 20]} />
          <meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} />
        </mesh>
        <RoundedBox args={[0.10, 0.28, 0.05]} position={[0.14, 0.88, 0.22]} rotation={[0.1, 0, -0.18]} radius={0.02} castShadow>
          <meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} />
        </RoundedBox>
        <mesh position={[0, 1.22, 0]} castShadow>
          <sphereGeometry args={[0.21, 20, 16]} />
          <meshPhysicalMaterial {...XMAS_SNOW} />
        </mesh>
        {[-0.075, 0.075].map((ex, i) => (
          <mesh key={i} position={[ex, 1.26, 0.19]}>
            <sphereGeometry args={[0.028, 10, 10]} />
            <meshPhysicalMaterial color="#18181B" {...XMAS_ABS} />
          </mesh>
        ))}
        <mesh position={[0, 1.21, 0.26]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.036, 0.18, 12]} />
          <meshPhysicalMaterial color="#FE8A18" {...XMAS_ABS} />
        </mesh>
        <group position={[0, 1.40, 0]} rotation={[-0.08, 0, 0.06]}>
          <mesh castShadow><cylinderGeometry args={[0.28, 0.28, 0.04, 20]} /><meshPhysicalMaterial color="#1B2A34" {...XMAS_ABS} /></mesh>
          <mesh position={[0, 0.14, 0]} castShadow><cylinderGeometry args={[0.17, 0.19, 0.26, 20]} /><meshPhysicalMaterial color="#1B2A34" {...XMAS_ABS} /></mesh>
          <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.196, 0.196, 0.06, 20]} /><meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} /></mesh>
        </group>
        <mesh position={[-0.36, 0.86, 0]} rotation={[0, 0, 0.95]} castShadow><cylinderGeometry args={[0.022, 0.028, 0.36, 8]} /><meshPhysicalMaterial color="#582A12" {...XMAS_ABS} /></mesh>
        <mesh position={[0.36, 0.86, 0]} rotation={[0, 0, -0.95]} castShadow><cylinderGeometry args={[0.022, 0.028, 0.36, 8]} /><meshPhysicalMaterial color="#582A12" {...XMAS_ABS} /></mesh>
      </group>
    </group>
  );
}

function LegoRudolphReindeer({ position = [0, 0, 0], isLead = true }) {
  const noseRef = useRef();
  useFrame(({ clock }) => {
    if (noseRef.current) noseRef.current.material.emissiveIntensity = 1.6 + Math.sin(clock.elapsedTime * 5) * 0.7;
  });
  return (
    <group position={position}>
      <RoundedBox args={[0.28, 0.24, 0.56]} position={[0, 0.44, 0]} radius={0.07} castShadow>
        <meshPhysicalMaterial color="#7C4728" {...XMAS_ABS} />
      </RoundedBox>
      <RoundedBox args={[0.30, 0.16, 0.22]} position={[0, 0.48, 0]} radius={0.04}>
        <meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} />
      </RoundedBox>
      {[[-0.09, 0.18], [0.09, 0.18], [-0.09, -0.18], [0.09, -0.18]].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0.18, lz]}>
          <mesh castShadow><cylinderGeometry args={[0.036, 0.032, 0.34, 10]} /><meshPhysicalMaterial color="#7C4728" {...XMAS_ABS} /></mesh>
          <mesh position={[0, -0.16, 0]}><cylinderGeometry args={[0.038, 0.042, 0.05, 10]} /><meshPhysicalMaterial color="#18181B" {...XMAS_ABS} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.62, 0.24]} rotation={[0.35, 0, 0]} castShadow><cylinderGeometry args={[0.07, 0.09, 0.26, 12]} /><meshPhysicalMaterial color="#7C4728" {...XMAS_ABS} /></mesh>
      <RoundedBox args={[0.20, 0.19, 0.30]} position={[0, 0.76, 0.34]} radius={0.06} castShadow><meshPhysicalMaterial color="#8B5232" {...XMAS_ABS} /></RoundedBox>
      <mesh ref={noseRef} position={[0, 0.75, 0.50]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshStandardMaterial color={isLead ? '#EF4444' : '#18181B'} emissive={isLead ? '#EF4444' : '#000000'} emissiveIntensity={isLead ? 2.0 : 0} />
      </mesh>
      {[-0.09, 0.09].map((ex, i) => (<mesh key={i} position={[ex, 0.80, 0.42]}><sphereGeometry args={[0.022, 8, 8]} /><meshBasicMaterial color="#18181B" /></mesh>))}
      {[-0.08, 0.08].map((ax, i) => (
        <group key={i} position={[ax, 0.90, 0.28]} rotation={[-0.2, 0, i === 0 ? 0.35 : -0.35]}>
          <mesh castShadow><cylinderGeometry args={[0.016, 0.022, 0.22, 8]} /><meshPhysicalMaterial color="#E4CD9E" {...XMAS_ABS} /></mesh>
          <mesh position={[i === 0 ? -0.04 : 0.04, 0.05, 0.02]} rotation={[0, 0, i === 0 ? 0.7 : -0.7]}><cylinderGeometry args={[0.012, 0.016, 0.10, 8]} /><meshPhysicalMaterial color="#E4CD9E" {...XMAS_ABS} /></mesh>
        </group>
      ))}
    </group>
  );
}

export function LegoSantaSleighAndReindeer({ position = [0, 0, 0], rotationY = 0, scale = 1.0 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {[-0.44, 0.44].map((rx, i) => (
        <group key={i} position={[rx, 0, 0]}>
          <mesh geometry={SLEIGH_RUNNER_GEO} castShadow><meshPhysicalMaterial {...XMAS_GOLD} /></mesh>
          <mesh position={[0, 0.16, -0.45]}><cylinderGeometry args={[0.025, 0.025, 0.20, 8]} /><meshPhysicalMaterial {...XMAS_GOLD} /></mesh>
          <mesh position={[0, 0.16, 0.42]}><cylinderGeometry args={[0.025, 0.025, 0.20, 8]} /><meshPhysicalMaterial {...XMAS_GOLD} /></mesh>
        </group>
      ))}
      <mesh geometry={SLEIGH_HULL_GEO} position={[-0.42, 0.08, 0]} castShadow><meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} /></mesh>
      <mesh geometry={SLEIGH_HULL_GEO} position={[0.42, 0.08, 0]} castShadow><meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} /></mesh>
      <RoundedBox args={[0.84, 0.14, 1.32]} position={[0, 0.24, -0.04]} radius={0.04} castShadow><meshPhysicalMaterial color="#991B1B" {...XMAS_ABS} /></RoundedBox>
      <RoundedBox args={[0.82, 0.34, 0.14]} position={[0, 0.42, 0.54]} rotation={[-0.22, 0, 0]} radius={0.04} castShadow><meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} /></RoundedBox>
      <RoundedBox args={[0.74, 0.14, 0.42]} position={[0, 0.36, 0.14]} radius={0.04}><meshPhysicalMaterial color="#1B5E32" {...XMAS_ABS} /></RoundedBox>
      <RoundedBox args={[0.74, 0.42, 0.12]} position={[0, 0.56, -0.08]} rotation={[-0.14, 0, 0]} radius={0.04}><meshPhysicalMaterial color="#1B5E32" {...XMAS_ABS} /></RoundedBox>
      <mesh position={[-0.14, 0.54, -0.44]} scale={[1.0, 1.05, 0.9]} castShadow><sphereGeometry args={[0.26, 16, 14]} /><meshPhysicalMaterial color="#8B5A2B" roughness={0.35} clearcoat={0.4} /></mesh>
      <LegoGiftBox position={[0.20, 0.31, -0.46]} rotationY={0.25} boxColor="#0055BF" ribbonColor="#F2CD37" size={[0.30, 0.28, 0.30]} />
      <LegoGiftBox position={[0.04, 0.58, -0.42]} rotationY={-0.3} boxColor="#F2CD37" ribbonColor="#C91A09" size={[0.24, 0.22, 0.24]} />
      {[-0.32, 0.32].map((lx, i) => (
        <mesh key={i} position={[lx, 0.46, 1.15]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 1.25, 8]} />
          <meshPhysicalMaterial {...XMAS_GOLD} />
        </mesh>
      ))}
      <LegoRudolphReindeer position={[-0.36, 0, 1.65]} isLead={true} />
      <LegoRudolphReindeer position={[0.36, 0, 1.65]} isLead={false} />
    </group>
  );
}

export function LegoChristmasWreath({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1.0 }) {
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      <mesh castShadow>
        <torusGeometry args={[0.30, 0.095, 14, 24]} />
        <meshPhysicalMaterial color="#1B5E32" {...XMAS_ABS} />
      </mesh>
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.30, Math.sin(a) * 0.30, 0.085]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshPhysicalMaterial
              color={i % 2 === 0 ? '#E11D48' : '#FDE047'}
              emissive={i % 2 === 0 ? '#E11D48' : '#F59E0B'}
              emissiveIntensity={0.8}
              roughness={0.1}
              clearcoat={1}
            />
          </mesh>
        );
      })}
      <group position={[0, 0.32, 0.08]}>
        <mesh position={[-0.09, 0, 0]} rotation={[0, 0, 0.45]}><torusGeometry args={[0.075, 0.025, 8, 14]} /><meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} /></mesh>
        <mesh position={[0.09, 0, 0]} rotation={[0, 0, -0.45]}><torusGeometry args={[0.075, 0.025, 8, 14]} /><meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} /></mesh>
        <mesh><sphereGeometry args={[0.042, 10, 10]} /><meshPhysicalMaterial color="#F2CD37" metalness={0.7} roughness={0.18} /></mesh>
      </group>
    </group>
  );
}

export function LegoCandyCane({ position = [0, 0, 0], rotationY = 0, scale = 1.0 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.04, 0]} castShadow><cylinderGeometry args={[0.16, 0.19, 0.08, 16]} /><meshPhysicalMaterial {...XMAS_SNOW} /></mesh>
      <mesh geometry={CANDY_CANE_CURVE_GEO} castShadow><meshPhysicalMaterial color="#F4F6F8" {...XMAS_ABS} /></mesh>
      {[0.18, 0.36, 0.54, 0.72].map((cy, i) => (
        <mesh key={i} position={[0, cy, 0]} rotation={[0.25, 0, 0]}>
          <cylinderGeometry args={[0.059, 0.059, 0.085, 14]} />
          <meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} />
        </mesh>
      ))}
      <mesh position={[0.16, 1.06, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.059, 0.059, 0.09, 14]} />
        <meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} />
      </mesh>
    </group>
  );
}

export function LegoGarlandString({ start = [-4, 2.5, 0], end = [4, 2.5, 0], sag = 0.25, bulbs = 12 }) {
  const pts = useMemo(() => {
    const arr = [];
    for (let i = 0; i <= bulbs; i++) {
      const t = i / bulbs;
      const x = THREE.MathUtils.lerp(start[0], end[0], t);
      const y = THREE.MathUtils.lerp(start[1], end[1], t) - Math.sin(t * Math.PI) * sag;
      const z = THREE.MathUtils.lerp(start[2], end[2], t);
      arr.push(new THREE.Vector3(x, y, z));
    }
    return arr;
  }, [start, end, sag, bulbs]);

  const tubeGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 24, 0.065, 8, false);
  }, [pts]);

  const bulbColors = ['#FDE047', '#EF4444', '#38BDF8', '#22C55E', '#F472B6'];

  return (
    <group>
      <mesh geometry={tubeGeo} castShadow>
        <meshPhysicalMaterial color="#1B5E32" {...XMAS_ABS} />
      </mesh>
      {pts.slice(1, -1).map((p, i) => (
        <mesh key={i} position={[p.x, p.y - 0.09, p.z]}>
          <sphereGeometry args={[0.052, 10, 10]} />
          <meshStandardMaterial color={bulbColors[i % bulbColors.length]} emissive={bulbColors[i % bulbColors.length]} emissiveIntensity={1.8} />
        </mesh>
      ))}
    </group>
  );
}

export function LegoChristmasFireplace({ position = [0, 0, 0], rotationY = 0, scale = 1.0 }) {
  const fireRef = useRef();
  useFrame(({ clock }) => {
    if (fireRef.current) {
      const s = 0.92 + Math.sin(clock.elapsedTime * 11) * 0.14;
      fireRef.current.scale.set(s, 0.94 + Math.cos(clock.elapsedTime * 9) * 0.18, s);
    }
  });
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <RoundedBox args={[1.65, 0.16, 0.85]} position={[0, 0.08, 0]} radius={0.03} castShadow receiveShadow><meshPhysicalMaterial color="#6C6E68" {...XMAS_ABS} /></RoundedBox>
      <RoundedBox args={[0.40, 1.08, 0.72]} position={[-0.56, 0.68, -0.02]} radius={0.03} castShadow><meshPhysicalMaterial color="#8C2D19" {...XMAS_ABS} /></RoundedBox>
      <RoundedBox args={[0.40, 1.08, 0.72]} position={[0.56, 0.68, -0.02]} radius={0.03} castShadow><meshPhysicalMaterial color="#8C2D19" {...XMAS_ABS} /></RoundedBox>
      <RoundedBox args={[1.56, 0.36, 0.74]} position={[0, 1.18, -0.02]} radius={0.03} castShadow><meshPhysicalMaterial color="#8C2D19" {...XMAS_ABS} /></RoundedBox>
      <RoundedBox args={[1.76, 0.12, 0.86]} position={[0, 1.40, 0.02]} radius={0.03} castShadow><meshPhysicalMaterial color="#F4F6F8" {...XMAS_SNOW} /></RoundedBox>
      <RoundedBox args={[0.92, 0.86, 0.56]} position={[0, 1.88, -0.08]} radius={0.03} castShadow><meshPhysicalMaterial color="#720E0F" {...XMAS_ABS} /></RoundedBox>
      <mesh position={[0, 0.24, 0]} rotation={[0, 0.3, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.62, 10]} /><meshPhysicalMaterial color="#582A12" {...XMAS_ABS} /></mesh>
      <group ref={fireRef} position={[0, 0.36, 0]}>
        <mesh position={[0, 0.14, 0]}><coneGeometry args={[0.16, 0.42, 8]} /><meshPhysicalMaterial color="#FE8A18" emissive="#F97316" emissiveIntensity={1.9} transparent opacity={0.82} /></mesh>
        <mesh position={[0, 0.08, 0.05]}><coneGeometry args={[0.10, 0.28, 8]} /><meshPhysicalMaterial color="#FDE047" emissive="#FACC15" emissiveIntensity={2.2} transparent opacity={0.9} /></mesh>
      </group>
      <pointLight position={[0, 0.55, 0.35]} intensity={2.6} distance={8} color="#FB923C" />
      {[-0.44, 0, 0.44].map((sx, i) => (
        <group key={i} position={[sx, 1.24, 0.39]}>
          <RoundedBox args={[0.13, 0.06, 0.06]} position={[0, 0.08, 0]} radius={0.015}><meshPhysicalMaterial color="#F4F6F8" {...XMAS_SNOW} /></RoundedBox>
          <RoundedBox args={[0.11, 0.18, 0.05]} position={[0, -0.03, 0]} radius={0.02}><meshPhysicalMaterial color={i === 1 ? '#1B5E32' : '#C91A09'} {...XMAS_ABS} /></RoundedBox>
          <RoundedBox args={[0.16, 0.08, 0.06]} position={[0.04, -0.11, 0]} radius={0.025}><meshPhysicalMaterial color={i === 1 ? '#1B5E32' : '#C91A09'} {...XMAS_ABS} /></RoundedBox>
        </group>
      ))}
      <LegoChristmasWreath position={[0, 1.88, 0.24]} scale={0.78} />
    </group>
  );
}

export function LegoFallingSnow({ count = 200, area = 28, height = 14, center = [0, 0, 0] }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: center[0] + (((i * 73.13) % 100) / 100 - 0.5) * area,
        y: ((i * 37.7) % 100) / 100 * height,
        z: center[2] + (((i * 41.9) % 100) / 100 - 0.5) * area,
        speed: 0.55 + (i % 7) * 0.14,
        drift: 0.4 + (i % 5) * 0.15,
        phase: i * 0.65,
        size: 0.045 + (i % 4) * 0.016
      })),
    [count, area, height, center]
  );

  useFrame(({ clock }, delta) => {
    if (!meshRef.current) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y -= f.speed * dt;
      if (f.y < 0.15) f.y = height;
      const sx = f.x + Math.sin(t * f.drift + f.phase) * 0.45;
      const sz = f.z + Math.cos(t * f.drift * 0.8 + f.phase) * 0.45;
      dummy.position.set(sx, f.y, sz);
      dummy.scale.setScalar(f.size);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#FFFFFF" transparent opacity={0.86} />
    </instancedMesh>
  );
}

export function LegoSantaHat({ position = [0, 0.11, 0], scale = 1.0 }) {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.175, 0.044, 12, 22]} />
        <meshPhysicalMaterial {...XMAS_SNOW} />
      </mesh>
      <mesh position={[0, 0.13, -0.01]} rotation={[-0.14, 0, -0.18]} castShadow>
        <coneGeometry args={[0.17, 0.28, 20]} />
        <meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} />
      </mesh>
      <mesh position={[0.09, 0.24, -0.04]} rotation={[-0.25, 0, -0.82]} castShadow>
        <coneGeometry args={[0.072, 0.16, 14]} />
        <meshPhysicalMaterial color="#C91A09" {...XMAS_ABS} />
      </mesh>
      <mesh position={[0.17, 0.25, -0.06]} castShadow>
        <sphereGeometry args={[0.056, 14, 14]} />
        <meshPhysicalMaterial {...XMAS_SNOW} />
      </mesh>
    </group>
  );
}
