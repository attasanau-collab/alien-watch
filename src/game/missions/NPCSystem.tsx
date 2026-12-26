import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { COLLECTIBLE_CORES, INITIAL_NPCS } from './missionData';
import { useGameStore } from '../../stores/useGameStore';
import { runtime } from '../core/runtime';
import { inputState } from '../../stores/useInputStore';

export const NPCAndCollectibleSystem: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const collectedCoreIds = useGameStore((s) => s.collectedCoreIds);
  const missions = useGameStore((s) => s.missions);
  const collectCore = useGameStore((s) => s.collectCore);
  const talkToNPC = useGameStore((s) => s.talkToNPC);
  const setNearbyInteract = useGameStore((s) => s.setNearbyInteract);

  const coreRefs = useRef<(THREE.Group | null)[]>([]);
  const beaconRef = useRef<THREE.Mesh>(null);

  const activeMainMission = missions.find((m) => m.status === 'active' && (m.category === 'main' || m.category === 'boss'));

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = performance.now() * 0.001;

    // Spin collectible cores
    coreRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      grp.rotation.y += dt * 1.8;
      grp.position.y = COLLECTIBLE_CORES[idx].position[1] + Math.sin(t * 2.8 + idx) * 0.25;
    });

    if (beaconRef.current) {
      beaconRef.current.rotation.y += dt * 1.1;
    }

    if (phase !== 'playing') return;

    const px = runtime.playerPos.x;
    const py = runtime.playerPos.y;
    const pz = runtime.playerPos.z;

    // Auto-pickup Alien Energy Cores on proximity (within 2.6m)
    for (const core of COLLECTIBLE_CORES) {
      if (collectedCoreIds.includes(core.id)) continue;
      const d = Math.hypot(px - core.position[0], py - core.position[1], pz - core.position[2]);
      if (d < 2.6) {
        collectCore(core.id);
      }
    }

    // Check closest NPC for [E] interaction
    let closestNpc: (typeof INITIAL_NPCS)[number] | null = null;
    let closestDist = 4.6;
    for (const npc of INITIAL_NPCS) {
      const d = Math.hypot(px - npc.position[0], pz - npc.position[2]);
      if (d < closestDist) {
        closestDist = d;
        closestNpc = npc;
      }
    }

    if (closestNpc) {
      setNearbyInteract({
        type: 'npc',
        id: closestNpc.id,
        label: `[E] พูดคุยกับ ${closestNpc.name}`,
      });
      if (inputState.interactPressed) {
        inputState.interactPressed = false;
        talkToNPC(closestNpc.id, closestNpc.name, closestNpc.role, closestNpc.dialogues.default);
      }
    } else {
      setNearbyInteract(null);
    }
  });

  return (
    <group>
      {/* Interactive 3D NPCs */}
      {INITIAL_NPCS.map((npc) => (
        <group key={npc.id} position={npc.position}>
          {/* Pedestal glow ring */}
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.95, 1.18, 24]} />
            <meshBasicMaterial color={npc.color} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
          {/* Stylized Sci-Fi NPC Figure */}
          <mesh position={[0, 0.95, 0]} castShadow>
            <capsuleGeometry args={[0.3, 0.85, 6, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.4} />
          </mesh>
          <mesh position={[0, 1.72, 0]} castShadow>
            <sphereGeometry args={[0.23, 12, 12]} />
            <meshStandardMaterial color="#e6b89c" roughness={0.6} />
          </mesh>
          {/* Glowing Holographic Visor */}
          <mesh position={[0, 1.75, 0.19]}>
            <boxGeometry args={[0.26, 0.08, 0.08]} />
            <meshBasicMaterial color={npc.color} toneMapped={false} />
          </mesh>
          {/* Floating Quest Indicator Diamond */}
          <mesh position={[0, 2.38, 0]}>
            <octahedronGeometry args={[0.18, 0]} />
            <meshBasicMaterial color={npc.color} toneMapped={false} />
          </mesh>

          <Html position={[0, 2.85, 0]} center distanceFactor={14} occlude={false}>
            <div
              style={{
                background: 'rgba(5, 12, 28, 0.86)',
                border: `1px solid ${npc.color}`,
                color: '#f8fafc',
                padding: '3px 9px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                textShadow: `0 0 8px ${npc.color}`,
              }}
            >
              {npc.name}
            </div>
          </Html>
        </group>
      ))}

      {/* Collectible Alien Energy Cores */}
      {COLLECTIBLE_CORES.map((core, idx) => {
        if (collectedCoreIds.includes(core.id)) return null;
        return (
          <group
            key={core.id}
            ref={(el) => {
              coreRefs.current[idx] = el;
            }}
            position={core.position}
          >
            <mesh>
              <octahedronGeometry args={[0.48, 0]} />
              <meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={2.4} toneMapped={false} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.72, 0.04, 8, 24]} />
              <meshBasicMaterial color="#00f5d4" toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* Active Main Mission Waypoint Sky Beam */}
      {activeMainMission && (
        <group position={[activeMainMission.waypoint[0], activeMainMission.waypoint[1], activeMainMission.waypoint[2]]}>
          <mesh ref={beaconRef} position={[0, 24, 0]}>
            <cylinderGeometry args={[0.35, 0.75, 48, 12, 1, true]} />
            <meshBasicMaterial
              color="#00ff88"
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
