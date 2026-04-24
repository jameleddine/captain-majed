/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text3D, Center } from '@react-three/drei';
import { v4 as uuidv4 } from 'uuid';
import { useStore } from '../../store';
import { GameObject, ObjectType, LANE_WIDTH, SPAWN_DISTANCE, REMOVE_DISTANCE, GameStatus, TEAM_COLORS } from '../../types';
import { audio } from '../System/Audio';

// Theme Constants
const DEFENDER_GEO = new THREE.CylinderGeometry(0.3, 0.2, 1.8, 8);
const HEAD_GEO = new THREE.SphereGeometry(0.35, 12, 12);
const BALL_GEO = new THREE.IcosahedronGeometry(0.3, 1);
const GOAL_POLE_GEO = new THREE.CylinderGeometry(0.1, 0.1, 7, 8);
const FONT_URL = "https://cdn.jsdelivr.net/npm/three/examples/fonts/helvetiker_bold.typeface.json";

const GameEntity: React.FC<{ data: GameObject }> = React.memo(({ data }) => {
    const groupRef = useRef<THREE.Group>(null);
    const { laneCount } = useStore();

    const materials = useMemo(() => ({
        defenderMat: new THREE.MeshToonMaterial({ color: '#ef4444' }), // Rival Red
        skinMat: new THREE.MeshToonMaterial({ color: '#ffdbac' }),
        ballMat: new THREE.MeshToonMaterial({ color: '#ffffff' }),
        goalMat: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.5, roughness: 0.2 }),
        letterMat: new THREE.MeshToonMaterial({ color: '#ffea00' })
    }), []);
    
    useFrame((state, delta) => {
        if (groupRef.current) {
            groupRef.current.position.set(data.position[0], data.position[1], data.position[2]);
            
            if (data.type === ObjectType.BALL_COLLECTIBLE || data.type === ObjectType.LETTER) {
                groupRef.current.rotation.y += delta * 2;
                groupRef.current.position.y = data.position[1] + Math.sin(state.clock.elapsedTime * 4) * 0.2;
            }
            
            if (data.type === ObjectType.CHALLANGER) {
                groupRef.current.position.y = data.position[1] + Math.abs(Math.sin(state.clock.elapsedTime * 10)) * 0.1;
            }
        }
    });

    return (
        <group ref={groupRef}>
            {(data.type === ObjectType.DEFENDER || data.type === ObjectType.CHALLANGER) && (
                <group position={[0, 0, 0]}>
                    <mesh geometry={DEFENDER_GEO} material={materials.defenderMat} />
                    <mesh geometry={HEAD_GEO} material={materials.skinMat} position={[0, 1.1, 0]} />
                    <mesh position={[0, 0, 0.21]} scale={[0.4, 0.6, 0.1]}>
                        <boxGeometry />
                        <meshBasicMaterial color="white" />
                    </mesh>
                </group>
            )}

            {data.type === ObjectType.BALL_COLLECTIBLE && (
                <group>
                    <mesh geometry={BALL_GEO} material={materials.ballMat} />
                    <mesh geometry={BALL_GEO} material={new THREE.MeshBasicMaterial({ color: 'black', wireframe: true })} scale={[1.01, 1.01, 1.01]} />
                </group>
            )}

            {data.type === ObjectType.LETTER && (
                <Center>
                    <Text3D font={FONT_URL} size={1.2} height={0.2}>
                        {data.value}
                        <primitive object={materials.letterMat} attach="material" />
                    </Text3D>
                </Center>
            )}

            {data.type === ObjectType.STADIUM_GATE && (
                <group>
                    <mesh position={[-laneCount * LANE_WIDTH / 2 - 1, 3.5, 0]} geometry={GOAL_POLE_GEO} material={materials.goalMat} />
                    <mesh position={[laneCount * LANE_WIDTH / 2 + 1, 3.5, 0]} geometry={GOAL_POLE_GEO} material={materials.goalMat} />
                    <mesh position={[0, 7, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, laneCount * LANE_WIDTH + 2, 1]}>
                         <cylinderGeometry args={[0.1, 0.1, 1]} />
                         <meshStandardMaterial color="white" />
                    </mesh>
                    <Center position={[0, 8.5, 0]}>
                        <Text3D font={FONT_URL} size={1.5} height={0.4}>
                            STADIUM SHOP
                            <meshBasicMaterial color="#ffff00" />
                        </Text3D>
                    </Center>
                </group>
            )}

            {data.type === ObjectType.TACKLE_PROJ && (
                 <group rotation={[-Math.PI / 2.5, 0, 0]}>
                    <mesh geometry={DEFENDER_GEO} material={materials.defenderMat} />
                    <mesh geometry={HEAD_GEO} material={materials.skinMat} position={[0, 1.1, 0]} />
                 </group>
            )}
        </group>
    );
});

export const LevelManager: React.FC = () => {
    const { status, speed, collectGem, collectLetter, collectedLetters, laneCount, setDistance, openShop, level, advanceLevel } = useStore();
    const objectsRef = useRef<GameObject[]>([]);
    const [renderTrigger, setRenderTrigger] = useState(0);
    const distanceTraveled = useRef(0);
    const nextLetterDistance = useRef(100);

    const playerObjRef = useRef<THREE.Object3D | null>(null);

    useEffect(() => {
        if (status === GameStatus.MENU || status === GameStatus.GAME_OVER) {
            objectsRef.current = [];
            distanceTraveled.current = 0;
            setRenderTrigger(t => t+1);
        }
    }, [status]);

    useFrame((state, delta) => {
        if (status !== GameStatus.PLAYING) return;
        
        const safeDelta = Math.min(delta, 0.05);
        const playerSpeed = speed * safeDelta;
        distanceTraveled.current += playerSpeed;

        if (!playerObjRef.current) {
            const group = state.scene.getObjectByName('PlayerGroup');
            if (group && group.children.length > 0) {
                playerObjRef.current = group.children[0];
            }
        }
        const playerPos = new THREE.Vector3();
        if (playerObjRef.current) playerObjRef.current.getWorldPosition(playerPos);

        const currentObjects = objectsRef.current;
        const keptObjects: GameObject[] = [];

        // Track furthest Z relative to spawning (closest to spawn point)
        let furthestZ = 0;

        for (const obj of currentObjects) {
            let moveSpeed = playerSpeed;
            if (obj.type === ObjectType.TACKLE_PROJ) moveSpeed += 15 * safeDelta;
            
            obj.position[2] += moveSpeed;

            if (obj.type !== ObjectType.TACKLE_PROJ && obj.type !== ObjectType.STADIUM_GATE) {
                // negative Z is further away
                if (obj.position[2] < furthestZ) {
                    furthestZ = obj.position[2];
                }
            }

            if (obj.active && Math.abs(obj.position[2] - playerPos.z) < 1.0) {
                const dx = Math.abs(obj.position[0] - playerPos.x);
                if (dx < 1.0) {
                    if (obj.type === ObjectType.DEFENDER || obj.type === ObjectType.CHALLANGER || obj.type === ObjectType.TACKLE_PROJ) {
                        if (playerPos.y < 1.5) { 
                            window.dispatchEvent(new Event('player-hit'));
                            obj.active = false;
                        }
                    } else if (obj.type === ObjectType.BALL_COLLECTIBLE) {
                        collectGem(50);
                        audio.playGemCollect();
                        obj.active = false;
                    } else if (obj.type === ObjectType.LETTER && obj.targetIndex !== undefined) {
                        collectLetter(obj.targetIndex);
                        audio.playLetterCollect();
                        obj.active = false;
                    } else if (obj.type === ObjectType.STADIUM_GATE) {
                        advanceLevel();
                        openShop();
                        obj.active = false;
                    }
                }
            }

            if (obj.position[2] < REMOVE_DISTANCE) keptObjects.push(obj);
        }

        // Spawning with controlled gap
        const minGap = 15 + (speed * 0.5);
        const spawnZ = -SPAWN_DISTANCE;

        // If no objects or the furthest object has moved past the gap threshold
        if (furthestZ > -SPAWN_DISTANCE + minGap || keptObjects.length === 0) {
            const lane = Math.floor(Math.random() * laneCount) - Math.floor(laneCount / 2);
            const typeProb = Math.random();
            let newObj: GameObject | null = null;

            if (distanceTraveled.current > nextLetterDistance.current) {
                const target = ['J','A','M','E','L','!'];
                const availableIndices = target.map((_, i) => i).filter(i => !collectedLetters.includes(i));
                if (availableIndices.length > 0) {
                    const idx = availableIndices[Math.floor(Math.random() * availableIndices.length)];
                    newObj = { id: uuidv4(), type: ObjectType.LETTER, position: [lane * LANE_WIDTH, 1.2, spawnZ], active: true, value: target[idx], targetIndex: idx };
                    nextLetterDistance.current += 150 + (level * 20);
                }
            } else if (typeProb > 0.4) {
                newObj = { id: uuidv4(), type: ObjectType.DEFENDER, position: [lane * LANE_WIDTH, 0.9, spawnZ], active: true };
            } else if (typeProb > 0.1) {
                newObj = { id: uuidv4(), type: ObjectType.BALL_COLLECTIBLE, position: [lane * LANE_WIDTH, 0.5, spawnZ], active: true };
            } else if (level >= 2) {
                newObj = { id: uuidv4(), type: ObjectType.TACKLE_PROJ, position: [lane * LANE_WIDTH, 0.3, spawnZ], active: true };
            }

            if (newObj) keptObjects.push(newObj);
        }

        if (collectedLetters.length === 6 && !keptObjects.some(o => o.type === ObjectType.STADIUM_GATE)) {
             keptObjects.push({ id: uuidv4(), type: ObjectType.STADIUM_GATE, position: [0, 0, -140], active: true });
        }

        objectsRef.current = keptObjects;
        setRenderTrigger(t => t + 1);
    });

    return (
        <group>
            {objectsRef.current.map(obj => obj.active && <GameEntity key={obj.id} data={obj} />)}
        </group>
    );
};
