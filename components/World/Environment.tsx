/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../../store';
import { LANE_WIDTH } from '../../types';

const GrassField: React.FC = () => {
  const speed = useStore(state => state.speed);
  const { laneCount } = useStore();
  const meshRef = useRef<THREE.Mesh>(null);
  const offsetRef = useRef(0);

  // Field markings and grass pattern
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOffset: { value: 0 },
        uLaneCount: { value: laneCount },
        uLaneWidth: { value: LANE_WIDTH }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uOffset;
        uniform float uLaneCount;
        uniform float uLaneWidth;

        void main() {
          // Continuous scrolling
          float zOffset = vUv.y * 300.0 - uOffset;
          
          // Grass Pattern (Stripes)
          float grassStripes = sin(zOffset * 0.4);
          vec3 grassColor1 = vec3(0.1, 0.6, 0.1); // Base Green
          vec3 grassColor2 = vec3(0.15, 0.7, 0.15); // Lighter Green
          vec3 color = mix(grassColor1, grassColor2, smoothstep(-0.1, 0.1, grassStripes));

          // Field Markings (Lane Lines)
          float halfTotalWidth = (uLaneCount * uLaneWidth) / 2.0;
          float xPos = (vUv.x - 0.5) * 300.0; // Map UV to world units approx
          
          // Only draw markings in the play area
          if (abs(xPos) <= halfTotalWidth + 0.1) {
              // Lane separators (White lines)
              for(float i = 0.0; i <= 10.0; i++) {
                  if (i > uLaneCount) break;
                  float lineX = -halfTotalWidth + (i * uLaneWidth);
                  float distToLine = abs(xPos - lineX);
                  if (distToLine < 0.1) color = vec3(1.0, 1.0, 1.0);
              }
              
              // Cross lines (Vertical markings every 20 units)
              float crossLine = mod(zOffset, 30.0);
              if (crossLine < 0.2) color = vec3(1.0, 1.0, 1.0);
          }

          gl_FragColor = vec4(color, 1.0);
        }
      `
    });
  }, [laneCount]);

  useFrame((state, delta) => {
    offsetRef.current += speed * delta;
    material.uniforms.uOffset.value = offsetRef.current;
  });

  return (
    <mesh 
        ref={meshRef} 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, -0.05, -100]}
    >
      <planeGeometry args={[300, 400]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
};

const Sky: React.FC = () => {
    return (
        <mesh position={[0, 0, -250]}>
            <planeGeometry args={[1000, 500]} />
            <meshBasicMaterial>
                <gradientTexture
                    stops={[0, 1]}
                    colors={['#87ceeb', '#ffffff']} // Sky blue to horizon white
                />
            </meshBasicMaterial>
        </mesh>
    );
}

const AnimeSun: React.FC = () => {
    const sunRef = useRef<THREE.Mesh>(null);

    useFrame((state) => {
        if (sunRef.current) {
            sunRef.current.position.y = 40 + Math.sin(state.clock.elapsedTime * 0.5) * 0.5;
        }
    });

    return (
        <group position={[50, 40, -200]}>
            {/* Main Sun Body */}
            <mesh ref={sunRef}>
                <circleGeometry args={[20, 32]} />
                <meshBasicMaterial color="#ffea00" />
            </mesh>
            {/* Glow Aura */}
            <mesh scale={[1.2, 1.2, 1]}>
                <circleGeometry args={[20, 32]} />
                <meshBasicMaterial color="#ffea00" transparent opacity={0.3} />
            </mesh>
        </group>
    );
};

// Clouds for nostalgic feel
const Clouds: React.FC = () => {
    const cloudGeos = useMemo(() => {
        return new Array(15).fill(0).map(() => ({
            pos: [
                (Math.random() - 0.5) * 400,
                20 + Math.random() * 40,
                -150 - Math.random() * 100
            ],
            scale: 2 + Math.random() * 5
        }));
    }, []);

    return (
        <group>
            {cloudGeos.map((c, i) => (
                <mesh key={i} position={c.pos as [number, number, number]} scale={[c.scale * 2, c.scale, 1]}>
                    <sphereGeometry args={[1, 8, 8]} />
                    <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
                </mesh>
            ))}
        </group>
    );
};

const StadiumBackground: React.FC = () => {
    return (
      <group position={[0, 0, -220]}>
          <mesh position={[0, 15, 0]}>
              <boxGeometry args={[800, 50, 5]} />
              <meshStandardMaterial color="#1e3a8a" />
          </mesh>
          {/* Spotlights */}
          {[-150, -80, 80, 150].map((x, i) => (
              <group key={i} position={[x, 40, 0]}>
                  <mesh>
                      <sphereGeometry args={[4, 16, 16]} />
                      <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh rotation={[0.4, 0, 0]} position={[0, -40, 20]}>
                      <coneGeometry args={[15, 100, 32]} />
                      <meshBasicMaterial color="#ffffff" transparent opacity={0.15} />
                  </mesh>
              </group>
          ))}
      </group>
    );
};

export const Environment: React.FC = () => {
  const { laneCount } = useStore();
  return (
    <>
      <color attach="background" args={['#a5f3fc']} />
      <fog attach="fog" args={['#a5f3fc', 50, 250]} />
      
      <ambientLight intensity={0.8} color="#ffffff" />
      <directionalLight 
        position={[20, 50, 20]} 
        intensity={2.0} 
        color="#fff9e6" 
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      
      <GrassField />
      <AnimeSun />
      <Clouds />
      <StadiumBackground />

      {/* Decorative Goalpost in the far distance */}
      <group position={[0, 0, -200]}>
          <mesh position={[-laneCount * LANE_WIDTH / 2, 4, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 8]} />
              <meshBasicMaterial color="white" />
          </mesh>
          <mesh position={[laneCount * LANE_WIDTH / 2, 4, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 8]} />
              <meshBasicMaterial color="white" />
          </mesh>
          <mesh position={[0, 8, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.2, 0.2, laneCount * LANE_WIDTH]} />
              <meshBasicMaterial color="white" />
          </mesh>
      </group>
    </>
  );
};
