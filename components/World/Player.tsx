/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../../store';
import { LANE_WIDTH, GameStatus } from '../../types';
import { audio } from '../System/Audio';

// Physics Constants
const GRAVITY = 55;
const JUMP_FORCE = 18;

// Geometries for Anime Boy
const HEAD_GEO = new THREE.SphereGeometry(0.35, 16, 16);
const HAIR_GEO = new THREE.ConeGeometry(0.4, 0.6, 6);
const TORSO_GEO = new THREE.CylinderGeometry(0.28, 0.22, 0.7, 8);
const ARM_GEO = new THREE.CylinderGeometry(0.1, 0.08, 0.5, 8);
const LEG_GEO = new THREE.CylinderGeometry(0.12, 0.1, 0.6, 8);
const SHADOW_GEO = new THREE.CircleGeometry(0.6, 32);

// Soccer Ball Geometry
const BALL_GEO = new THREE.IcosahedronGeometry(0.22, 1);

export const Player: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const ballRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  
  // Limb Refs
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);

  const { status, laneCount, takeDamage, hasDoubleJump, isImmortalityActive } = useStore();
  const [lane, setLane] = React.useState(0);
  const targetX = useRef(0);
  
  const isJumping = useRef(false);
  const velocityY = useRef(0);
  const jumpsPerformed = useRef(0);
  const flipRotation = useRef(0);

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isInvincible = useRef(false);
  const lastDamageTime = useRef(0);

  // Materials with Anime look
  const materials = useMemo(() => {
    return {
      skinMat: new THREE.MeshToonMaterial({ color: '#ffdbac' }),
      jerseyMat: new THREE.MeshToonMaterial({ color: '#ffffff' }), // White jersey
      shortsMat: new THREE.MeshToonMaterial({ color: '#3b82f6' }), // Blue shorts
      hairMat: new THREE.MeshToonMaterial({ color: '#2a1a11' }), // Dark hair
      ballMat: new THREE.MeshToonMaterial({ color: '#ffffff' }),
      shadowMat: new THREE.MeshBasicMaterial({ color: '#000000', opacity: 0.25, transparent: true })
    };
  }, []);

  const triggerJump = () => {
    const maxJumps = hasDoubleJump ? 2 : 1;
    if (!isJumping.current) {
        audio.playJump(false);
        isJumping.current = true;
        jumpsPerformed.current = 1;
        velocityY.current = JUMP_FORCE;
    } else if (jumpsPerformed.current < maxJumps) {
        audio.playJump(true);
        jumpsPerformed.current += 1;
        velocityY.current = JUMP_FORCE;
        flipRotation.current = 0;
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status !== GameStatus.PLAYING) return;
      const maxLane = Math.floor(laneCount / 2);
      if (e.key === 'ArrowLeft') setLane(l => Math.max(l - 1, -maxLane));
      else if (e.key === 'ArrowRight') setLane(l => Math.min(l + 1, maxLane));
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') triggerJump();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, laneCount, hasDoubleJump]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    if (status !== GameStatus.PLAYING && status !== GameStatus.SHOP) return;

    // 1. Horizontal Movement
    targetX.current = lane * LANE_WIDTH;
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX.current, delta * 12);

    // 2. Physics
    if (isJumping.current) {
        groupRef.current.position.y += velocityY.current * delta;
        velocityY.current -= GRAVITY * delta;

        if (groupRef.current.position.y <= 0) {
            groupRef.current.position.y = 0;
            isJumping.current = false;
            jumpsPerformed.current = 0;
            velocityY.current = 0;
            if (modelRef.current) modelRef.current.rotation.x = 0;
        }

        if (jumpsPerformed.current === 2 && modelRef.current) {
            flipRotation.current -= delta * 12;
            if (flipRotation.current < -Math.PI * 2) flipRotation.current = -Math.PI * 2;
            modelRef.current.rotation.x = flipRotation.current;
        }
    }

    // 3. Anime Skeletal Animation
    const speedScale = 15;
    const time = state.clock.elapsedTime * speedScale;
    
    if (!isJumping.current) {
        // Dribbling Run Animation
        if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(time) * 0.8;
        if (rightArmRef.current) rightArmRef.current.rotation.x = Math.sin(time + Math.PI) * 0.8;
        if (leftLegRef.current) leftLegRef.current.rotation.x = Math.sin(time + Math.PI) * 1.1;
        if (rightLegRef.current) rightLegRef.current.rotation.x = Math.sin(time) * 1.1;
        
        if (modelRef.current) modelRef.current.position.y = 1.0 + Math.abs(Math.sin(time)) * 0.08;
    } else {
        // High Kick Jump Pose
        const lerpSpeed = delta * 8;
        if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -2, lerpSpeed);
        if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 1, lerpSpeed);
        if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -0.2, lerpSpeed);
        if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 2.2, lerpSpeed); // Heroic high kick
    }

    // 4. Soccer Ball Physics
    if (ballRef.current) {
        // Ball stays slightly in front
        ballRef.current.position.z = 0.8;
        // Ball bobs with steps
        if (!isJumping.current) {
            ballRef.current.position.y = 0.2 + Math.abs(Math.sin(time)) * 0.4;
            ballRef.current.rotation.x += delta * 20; 
        } else {
            ballRef.current.position.y = THREE.MathUtils.lerp(ballRef.current.position.y, 1.5, delta * 3);
            ballRef.current.rotation.x += delta * 5;
        }
    }

    // 5. Shadow
    if (shadowRef.current) {
        const h = groupRef.current.position.y;
        shadowRef.current.scale.setScalar(Math.max(0.3, 1 - h * 0.3));
        const mat = shadowRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0.05, 0.25 - h * 0.1);
    }

    // Flicker for damage
    if (isInvincible.current) {
        groupRef.current.visible = Math.floor(Date.now() / 50) % 2 === 0;
        if (Date.now() - lastDamageTime.current > 1500) isInvincible.current = false;
    } else {
        groupRef.current.visible = true;
    }
  });

  useEffect(() => {
     const checkHit = () => {
        if (isInvincible.current || isImmortalityActive) return;
        audio.playDamage();
        takeDamage();
        isInvincible.current = true;
        lastDamageTime.current = Date.now();
     };
     window.addEventListener('player-hit', checkHit);
     return () => window.removeEventListener('player-hit', checkHit);
  }, [takeDamage, isImmortalityActive]);

  return (
    <group ref={groupRef}>
      {/* Anime Boy Model */}
      <group ref={modelRef} position={[0, 1, 0]}>
        {/* Head & Hair */}
        <group position={[0, 0.65, 0]}>
            <mesh geometry={HEAD_GEO} material={materials.skinMat} castShadow />
            <group position={[0, 0.15, 0]}>
                <mesh geometry={HAIR_GEO} material={materials.hairMat} position={[0, 0, 0.1]} rotation={[0.5, 0, 0]} />
                <mesh geometry={HAIR_GEO} material={materials.hairMat} position={[0.2, 0, 0]} rotation={[0, 0.3, -0.4]} />
                <mesh geometry={HAIR_GEO} material={materials.hairMat} position={[-0.2, 0, 0]} rotation={[0, -0.3, 0.4]} />
            </group>
        </group>

        {/* Torso (Jersey) */}
        <mesh geometry={TORSO_GEO} material={materials.jerseyMat} position={[0, 0.2, 0]} castShadow />
        
        {/* Arms */}
        <group ref={rightArmRef} position={[0.35, 0.45, 0]}>
            <mesh geometry={ARM_GEO} material={materials.skinMat} position={[0, -0.2, 0]} />
        </group>
        <group ref={leftArmRef} position={[-0.35, 0.45, 0]}>
            <mesh geometry={ARM_GEO} material={materials.skinMat} position={[0, -0.2, 0]} />
        </group>

        {/* Legs (Shorts) */}
        <group position={[0, -0.15, 0]}>
            <group ref={rightLegRef} position={[0.15, 0, 0]}>
                <mesh geometry={LEG_GEO} material={materials.shortsMat} position={[0, -0.3, 0]} castShadow />
            </group>
            <group ref={leftLegRef} position={[-0.15, 0, 0]}>
                <mesh geometry={LEG_GEO} material={materials.shortsMat} position={[0, -0.3, 0]} castShadow />
            </group>
        </group>
      </group>

      {/* Soccer Ball */}
      <mesh ref={ballRef} geometry={BALL_GEO} material={materials.ballMat} position={[0, 0.22, 0.8]} castShadow>
          <meshBasicMaterial color="black" wireframe /> {/* Simple pentagon-ish look with wireframe */}
      </mesh>

      <mesh ref={shadowRef} rotation={[-Math.PI/2, 0, 0]} position={[0, 0.02, 0]} geometry={SHADOW_GEO} material={materials.shadowMat} />
    </group>
  );
};
