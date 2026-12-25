// src/metaverse/BlenderChibiAvatar.js (전 층 레고 미니피겨 일괄 전환 래퍼 · Zero GLB Overhead)
import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { SharedChibiAvatar } from '../pages/VirtualChurchLobby';
import { dampAngleY } from './LegoBrickCore';

export default function BlenderChibiAvatar({
  position = [0, 0, 0],
  targetPosition = null,
  patrolZ = null,
  patrolX = null,
  rotationY = 0,
  isWalking = false,
  isSeated = false,
  isPraiseTeam = false,
  isPastor = false,
  isDrummer = false,
  isPianist = false,
  gender = 'male',
  hairStyle = 'short',
  isSkirt = false,
  autoWave = false,
  santaHat = false,
  festiveScarf = false,
  emote = null,
  shirtColor = '#4F46E5',
  pantsColor = '#1E293B',
  hairColor = '#3B2820',
  nameTagTexture = null,
  speechBubbleText = null,
  onClick = null,
  seedOffset = 0,
  scale = 1.0
}) {
  const xPatrolGroupRef = useRef();
  const [xWalking, setXWalking] = useState(false);
  const patrolXState = useRef({ x: position[0], dir: 1, pauseTimer: 0 });

  useFrame((_, delta) => {
    if (!patrolX || !xPatrolGroupRef.current) return;
    const st = patrolXState.current;
    if (st.pauseTimer > 0) {
      st.pauseTimer -= delta;
      if (xWalking) setXWalking(false);
    } else {
      if (!xWalking) setXWalking(true);
      st.x += st.dir * delta * 0.65;
      if (st.x > patrolX[1]) {
        st.x = patrolX[1];
        st.dir = -1;
        st.pauseTimer = 2.4;
      } else if (st.x < patrolX[0]) {
        st.x = patrolX[0];
        st.dir = 1;
        st.pauseTimer = 2.4;
      }
      xPatrolGroupRef.current.position.x = st.x;
      xPatrolGroupRef.current.rotation.y = dampAngleY(xPatrolGroupRef.current.rotation.y, st.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 10, delta);
    }
  });

  const resolvedEmote =
    emote || (isPraiseTeam ? 'praise' : isPastor ? 'wave' : null);

  if (patrolX) {
    return (
      <group ref={xPatrolGroupRef} position={[position[0], position[1], position[2]]} scale={[scale, scale, scale]}>
        <SharedChibiAvatar
          position={[0, 0, 0]}
          rotationY={0}
          isWalking={xWalking}
          isSeated={Boolean(isSeated || isDrummer || isPianist)}
          gender={gender}
          hairStyle={hairStyle}
          isSkirt={isSkirt}
          autoWave={autoWave}
          santaHat={santaHat}
          festiveScarf={festiveScarf}
          emote={resolvedEmote}
          shirtColor={shirtColor}
          pantsColor={pantsColor}
          hairColor={hairColor}
          nameTagTexture={nameTagTexture}
          speechBubbleText={speechBubbleText}
          onClick={onClick}
          seedOffset={seedOffset}
        />
      </group>
    );
  }

  return (
    <group scale={[scale, scale, scale]}>
      <SharedChibiAvatar
        position={position}
        targetPosition={targetPosition}
        patrolZ={patrolZ}
        rotationY={rotationY}
        isWalking={isWalking}
        isSeated={Boolean(isSeated || isDrummer || isPianist)}
        gender={gender}
        hairStyle={hairStyle}
        isSkirt={isSkirt}
        autoWave={autoWave}
        santaHat={santaHat}
        festiveScarf={festiveScarf}
        emote={resolvedEmote}
        shirtColor={shirtColor}
        pantsColor={pantsColor}
        hairColor={hairColor}
        nameTagTexture={nameTagTexture}
        speechBubbleText={speechBubbleText}
        onClick={onClick}
        seedOffset={seedOffset}
      />
    </group>
  );
}