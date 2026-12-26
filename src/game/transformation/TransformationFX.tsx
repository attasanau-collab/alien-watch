import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { runtime } from '../core/runtime';

/**
 * 10-Stage Transformation Sequence VFX attached around the player:
 * - Watch energy flash & rising beam
 * - Spinning holographic Alien Watch glyph rings
 * - Enveloping energy cocoon shell
 * - Final radial burst expansion
 */
export const TransformationFX: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const shellRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const beamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const shellMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!groupRef.current) return;

    if (!runtime.transformActive) {
      groupRef.current.visible = false;
      return;
    }

    groupRef.current.visible = true;
    groupRef.current.position.copy(runtime.playerPos);

    const p = runtime.transformProgress; // 0 -> 1
    const col = runtime.transformColor || '#00ff88';

    if (matRef.current) {
      matRef.current.color.set(col);
      matRef.current.opacity = Math.sin(p * Math.PI) * 0.95;
    }
    if (beamMatRef.current) {
      beamMatRef.current.color.set(col);
      beamMatRef.current.opacity = Math.max(0, 1 - p) * 0.55;
    }
    if (shellMatRef.current) {
      shellMatRef.current.color.set(col);
      shellMatRef.current.opacity = p < 0.65 ? Math.sin((p / 0.65) * Math.PI) * 0.68 : 0;
    }

    if (beamRef.current) {
      const s = 0.6 + p * 2.2;
      beamRef.current.scale.set(s, 1, s);
    }
    if (ring1Ref.current) {
      ring1Ref.current.position.y = 0.2 + p * 3.4;
      ring1Ref.current.rotation.z += dt * 7;
      const rs = 0.7 + p * 2.1;
      ring1Ref.current.scale.set(rs, rs, rs);
    }
    if (ring2Ref.current) {
      ring2Ref.current.position.y = 3.2 - p * 2.6;
      ring2Ref.current.rotation.z -= dt * 8.5;
      const rs = 1.9 - p * 0.8;
      ring2Ref.current.scale.set(rs, rs, rs);
    }
    if (shellRef.current) {
      const sh = 0.7 + Math.sin(p * Math.PI) * 1.65;
      shellRef.current.scale.set(sh, sh * 1.35, sh);
      shellRef.current.rotation.y += dt * 5;
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Energy Pillar */}
      <mesh ref={beamRef} position={[0, 4.5, 0]}>
        <cylinderGeometry args={[1.1, 1.35, 9, 20, 1, true]} />
        <meshBasicMaterial
          ref={beamMatRef}
          color="#00ff88"
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Rising Holographic Glyph Ring 1 */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 2, 0, 0]} position={[0, 1, 0]}>
        <torusGeometry args={[1.35, 0.08, 8, 32]} />
        <meshBasicMaterial
          ref={matRef}
          color="#00ff88"
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Descending Holographic Glyph Ring 2 */}
      <mesh ref={ring2Ref} rotation={[Math.PI / 2, 0, 0]} position={[0, 2.2, 0]}>
        <torusGeometry args={[1.05, 0.06, 8, 24]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Enveloping Energy Cocoon */}
      <mesh ref={shellRef} position={[0, 1.2, 0]}>
        <icosahedronGeometry args={[1.1, 1]} />
        <meshBasicMaterial
          ref={shellMatRef}
          color="#00ff88"
          wireframe
          transparent
          opacity={0.6}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
};
