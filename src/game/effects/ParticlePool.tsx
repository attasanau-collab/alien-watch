import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { runtime } from '../core/runtime';
import { useGameStore } from '../../stores/useGameStore';
import { GRAPHICS_PRESETS } from '../core/constants';

const MAX_PARTICLES = 260;

interface ParticleSlot {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

/**
 * Object-pooled InstancedMesh Particle System + Shockwave Ring renderer.
 * Zero per-frame object allocations for rock-solid 60 FPS!
 */
export const ParticlePool: React.FC = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const waveGroupRef = useRef<THREE.Group>(null);
  const graphicsQuality = useGameStore((s) => s.settings.graphicsQuality);

  const slots = useMemo<ParticleSlot[]>(() => {
    const arr: ParticleSlot[] = [];
    for (let i = 0; i < MAX_PARTICLES; i++) {
      arr.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        size: 0.2,
        color: new THREE.Color('#00ff88'),
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const cursor = useRef(0);

  // Pre-allocated wave meshes pool (up to 12 simultaneous shockwaves)
  const wavePool = useMemo(() => new Array(12).fill(null), []);
  const waveMeshRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const scaleFactor = GRAPHICS_PRESETS[graphicsQuality].particleScale;

    // Drain particle spawn queue into pool
    while (runtime.particleQueue.length > 0) {
      const req = runtime.particleQueue.shift()!;
      const count = Math.max(4, Math.round(req.count * scaleFactor));
      for (let i = 0; i < count; i++) {
        const slot = slots[cursor.current];
        cursor.current = (cursor.current + 1) % MAX_PARTICLES;
        slot.active = true;
        slot.pos.set(req.position[0], req.position[1], req.position[2]);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI * 0.85;
        const spd = req.speed * (0.45 + Math.random() * 0.85);
        slot.vel.set(
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.cos(phi) * spd + 1.8,
          Math.sin(phi) * Math.sin(theta) * spd
        );
        slot.maxLife = 0.35 + Math.random() * 0.45;
        slot.life = slot.maxLife;
        slot.size = (req.size ?? 0.22) * (0.6 + Math.random() * 0.8);
        slot.color.set(req.color);
      }
    }

    // Update instanced particles
    const inst = meshRef.current;
    if (inst) {
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = slots[i];
        if (!p.active) {
          dummy.scale.set(0, 0, 0);
          dummy.position.set(0, -999, 0);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        p.vel.y -= 9.5 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const s = p.size * (p.life / p.maxLife);
        dummy.position.copy(p.pos);
        dummy.scale.set(s, s, s);
        dummy.rotation.set(p.life * 6, p.life * 4, 0);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        inst.setColorAt(i, p.color);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }

    // Update shockwaves
    for (let i = runtime.waves.length - 1; i >= 0; i--) {
      const w = runtime.waves[i];
      w.life -= dt;
      if (w.life <= 0) {
        runtime.waves.splice(i, 1);
      }
    }

    for (let i = 0; i < wavePool.length; i++) {
      const m = waveMeshRefs.current[i];
      if (!m) continue;
      const w = runtime.waves[i];
      if (!w) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      const progress = 1 - w.life / w.maxLife;
      const radius = 0.6 + progress * w.maxRadius;
      m.position.copy(w.position);
      m.scale.set(radius, w.height ?? 0.4, radius);
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.color.set(w.color);
      mat.opacity = (1 - progress) * 0.78;
    }
  });

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_PARTICLES]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <group ref={waveGroupRef}>
        {wavePool.map((_, i) => (
          <mesh
            key={i}
            ref={(el) => {
              waveMeshRefs.current[i] = el;
            }}
            visible={false}
          >
            <cylinderGeometry args={[1, 1, 1, 28, 1, true]} />
            <meshBasicMaterial
              color="#00ff88"
              transparent
              opacity={0.6}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};
