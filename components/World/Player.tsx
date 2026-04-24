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
const HEAD_GEO = new THREE.SphereGeometry(0.35, 12, 12);
const EYE_GEO = new THREE.SphereGeometry(0.06, 8, 8);
const HAIR_GEO = new THREE.ConeGeometry(0.4, 0.65, 5); 
const TORSO_GEO = new THREE.CylinderGeometry(0.28, 0.22, 0.7, 8);
const ARM_GEO = new THREE.CylinderGeometry(0.09, 0.08, 0.55, 8);
const LEG_GEO = new THREE.CylinderGeometry(0.12, 0.1, 0.6, 8);
const SHADOW_GEO = new THREE.CircleGeometry(0.6, 32);
const LOGO_GEO = new THREE.PlaneGeometry(0.25, 0.35);
const NOSE_GEO = new THREE.ConeGeometry(0.02, 0.08, 4);
const MOUTH_GEO = new THREE.TorusGeometry(0.06, 0.015, 8, 16, Math.PI);

// Soccer Ball Geometry
const BALL_GEO = new THREE.IcosahedronGeometry(0.24, 1);

export const Player: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const ballRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Group>(null);
  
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
      jerseyMat: new THREE.MeshToonMaterial({ color: '#ffffff' }), 
      shortsMat: new THREE.MeshToonMaterial({ color: '#3b82f6' }), 
      hairMat: new THREE.MeshToonMaterial({ color: '#2a1a11' }), 
      eyeMat: new THREE.MeshToonMaterial({ color: '#000000' }),
      ballMat: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1 }),
      shadowMat: new THREE.MeshBasicMaterial({ color: '#000000', opacity: 0.25, transparent: true }),
      logoMat: new THREE.MeshBasicMaterial({ 
          color: '#3b82f6', 
          transparent: true, 
          side: THREE.BackSide, // for number on back
          opacity: 0.9 
      })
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

    // Face forward (into the screen)
    if (modelRef.current) {
        modelRef.current.rotation.y = Math.PI;
    }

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
            flipRotation.current -= delta * 15;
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
        if (leftLegRef.current) leftLegRef.current.rotation.x = Math.sin(time + Math.PI) * 1.2;
        if (rightLegRef.current) rightLegRef.current.rotation.x = Math.sin(time) * 1.2;
        
        if (modelRef.current) modelRef.current.position.y = 1.0 + Math.abs(Math.sin(time)) * 0.08;
    } else {
        // High Kick Jump Pose
        const lerpSpeed = delta * 8;
        if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -2, lerpSpeed);
        if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 1, lerpSpeed);
        if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -0.2, lerpSpeed);
        if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 2.2, lerpSpeed); 
    }

    // 4. Soccer Ball Physics
    if (ballRef.current) {
        // Ball stays slightly in front (further down negative Z)
        ballRef.current.position.z = -1.0;
        if (!isJumping.current) {
            ballRef.current.position.y = 0.22 + Math.abs(Math.sin(time)) * 0.45;
            ballRef.current.rotation.x -= delta * 20; 
        } else {
            ballRef.current.position.y = THREE.MathUtils.lerp(ballRef.current.position.y, 1.6, delta * 4);
            ballRef.current.rotation.x -= delta * 5;
        }
    }

    // 5. Hero Aura Animation
    if (auraRef.current) {
        auraRef.current.rotation.y += delta * 5;
        auraRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 10) * 0.1);
        auraRef.current.visible = isImmortalityActive;
    }

    // 6. Shadow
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
    const handleTouchStart = (e: TouchEvent) => {
      touchStartX.current = e.touches[0].clientX;
      touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
        if (status !== GameStatus.PLAYING) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX.current;
        const deltaY = e.changedTouches[0].clientY - touchStartY.current;
        const maxLane = Math.floor(laneCount / 2);

        // Swipe Detection (Sensitivity threshold 30px)
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
             if (Math.abs(deltaX) > 30) {
                if (deltaX > 0) setLane(l => Math.min(l + 1, maxLane));
                else setLane(l => Math.max(l - 1, -maxLane));
             }
        } else {
             if (deltaY < -30) {
                triggerJump();
             }
        }
    };

    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);
    return () => {
        window.removeEventListener('touchstart', handleTouchStart);
        window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [status, laneCount, hasDoubleJump]);

  useEffect(() => {
     const checkHit = () => {
        if (isInvincible.current || isImmortalityActive) return;
        audio.playDamage();
        takeDamage();
        isInvincible.current = true;
        lastDamageTime.current = Date.now();
     };
     
     const handleExternalJump = () => {
        if (status === GameStatus.PLAYING) triggerJump();
     };

     const handleExternalAbility = () => {
        if (status === GameStatus.PLAYING) {
            const state = useStore.getState();
            if (state.hasImmortality && !state.isImmortalityActive) {
                state.activateImmortality();
            }
        }
     };

     window.addEventListener('player-hit', checkHit);
     window.addEventListener('player-jump-trigger', handleExternalJump);
     window.addEventListener('player-ability-trigger', handleExternalAbility);
     
     return () => {
        window.removeEventListener('player-hit', checkHit);
        window.removeEventListener('player-jump-trigger', handleExternalJump);
        window.removeEventListener('player-ability-trigger', handleExternalAbility);
     };
  }, [status, takeDamage, isImmortalityActive]);

  return (
    <group ref={groupRef}>
      {/* Hero Aura Effect */}
      <group ref={auraRef} visible={false}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.2, 1.4, 32]} />
              <meshBasicMaterial color="#ffff00" transparent opacity={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
              <ringGeometry args={[0.8, 1.0, 32]} />
              <meshBasicMaterial color="#3b82f6" transparent opacity={0.4} side={THREE.DoubleSide} />
          </mesh>
      </group>

      {/* Anime Boy Model */}
      <group ref={modelRef} position={[0, 1, 0]} name="PlayerGroup">
        {/* Head & Face */}
        <group position={[0, 0.65, 0]}>
            <mesh geometry={HEAD_GEO} material={materials.skinMat} castShadow />
            
            {/* Eyes */}
            <mesh geometry={EYE_GEO} material={materials.eyeMat} position={[0.12, 0.05, 0.28]} />
            <mesh geometry={EYE_GEO} material={materials.eyeMat} position={[-0.12, 0.05, 0.28]} />
            
            {/* Nose & Mouth */}
            <mesh geometry={NOSE_GEO} material={materials.skinMat} position={[0, 0, 0.33]} rotation={[1.2, 0, 0]} />
            <mesh geometry={MOUTH_GEO} material={new THREE.MeshBasicMaterial({ color: '#ffadad' })} position={[0, -0.15, 0.3]} rotation={[0, 0, Math.PI]} scale={[0.8, 1, 1]} />
            
            {/* Hair Spikes */}
            <group position={[0, 0.15, 0]}>
                <mesh geometry={HAIR_GEO} material={materials.hairMat} position={[0, 0.05, 0.1]} rotation={[0.6, 0, 0]} />
                <mesh geometry={HAIR_GEO} material={materials.hairMat} position={[0.2, 0.05, 0]} rotation={[0, 0.4, -0.5]} />
                <mesh geometry={HAIR_GEO} material={materials.hairMat} position={[-0.2, 0.05, 0]} rotation={[0, -0.4, 0.5]} />
                <mesh geometry={HAIR_GEO} material={materials.hairMat} position={[0, 0.2, -0.1]} rotation={[-0.3, 0, 0]} />
                <mesh geometry={HAIR_GEO} material={materials.hairMat} position={[0.15, 0.15, -0.15]} rotation={[-0.2, 0.2, -0.3]} />
                <mesh geometry={HAIR_GEO} material={materials.hairMat} position={[-0.15, 0.15, -0.15]} rotation={[-0.2, -0.2, 0.3]} />
            </group>
        </group>

        {/* Torso (Jersey) */}
        <group position={[0, 0.2, 0]}>
            <mesh geometry={TORSO_GEO} material={materials.jerseyMat} castShadow />
            {/* Jersey Number '10' on back */}
            <mesh position={[0, 0.1, -0.21]} geometry={LOGO_GEO} material={materials.logoMat} rotation={[0, Math.PI, 0]} />
            {/* Stripes/Detail on front */}
            <mesh position={[0, 0.2, 0.23]} scale={[0.1, 0.4, 0.1]}>
                <boxGeometry />
                <meshBasicMaterial color="#3b82f6" />
            </mesh>
        </group>
        
        {/* Arms */}
        <group ref={rightArmRef} position={[0.35, 0.45, 0]}>
            <mesh geometry={ARM_GEO} material={materials.skinMat} position={[0, -0.2, 0]} />
            {/* Shoulder Sleeve */}
            <mesh position={[0, 0.1, 0]} scale={[1.2, 0.3, 1.2]}>
                <cylinderGeometry args={[0.1, 0.1, 1, 8]} />
                <meshToonMaterial color="white" />
            </mesh>
        </group>
        <group ref={leftArmRef} position={[-0.35, 0.45, 0]}>
            <mesh geometry={ARM_GEO} material={materials.skinMat} position={[0, -0.2, 0]} />
            {/* Shoulder Sleeve */}
            <mesh position={[0, 0.1, 0]} scale={[1.2, 0.3, 1.2]}>
                <cylinderGeometry args={[0.1, 0.1, 1, 8]} />
                <meshToonMaterial color="white" />
            </mesh>
        </group>

        {/* Legs (Shorts) */}
        <group position={[0, -0.15, 0]}>
            <group ref={rightLegRef} position={[0.15, 0, 0]}>
                <mesh geometry={LEG_GEO} material={materials.shortsMat} position={[0, -0.3, 0]} castShadow />
                {/* Sock Detail */}
                <mesh position={[0, -0.45, 0]} scale={[1.1, 0.4, 1.1]}>
                    <cylinderGeometry args={[0.12, 0.12, 1, 8]} />
                    <meshToonMaterial color="white" />
                </mesh>
            </group>
            <group ref={leftLegRef} position={[-0.15, 0, 0]}>
                <mesh geometry={LEG_GEO} material={materials.shortsMat} position={[0, -0.3, 0]} castShadow />
                {/* Sock Detail */}
                <mesh position={[0, -0.45, 0]} scale={[1.1, 0.4, 1.1]}>
                    <cylinderGeometry args={[0.12, 0.12, 1, 8]} />
                    <meshToonMaterial color="white" />
                </mesh>
            </group>
        </group>
      </group>

      {/* Soccer Ball */}
      <mesh ref={ballRef} geometry={BALL_GEO} material={materials.ballMat} position={[0, 0.22, -1.0]} castShadow>
          <meshBasicMaterial color="black" wireframe /> 
      </mesh>

      <mesh ref={shadowRef} rotation={[-Math.PI/2, 0, 0]} position={[0, 0.02, 0]} geometry={SHADOW_GEO} material={materials.shadowMat} />
    </group>
  );
};
