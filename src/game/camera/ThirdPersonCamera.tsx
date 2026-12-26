import React, { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { runtime } from '../core/runtime';
import { inputState } from '../../stores/useInputStore';
import { useGameStore } from '../../stores/useGameStore';
import { getTerrainHeight } from '../core/worldHeight';

export const ThirdPersonCamera: React.FC = () => {
  const { camera } = useThree();
  const phase = useGameStore((s) => s.phase);
  const sensitivity = useGameStore((s) => s.settings.cameraSensitivity);
  const invertY = useGameStore((s) => s.settings.invertY);

  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const smoothedLook = useMemo(() => new THREE.Vector3(0, 2, 14), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // Menu cinematic orbit around Nova City monument
    if (phase === 'menu') {
      const t = performance.now() * 0.00025;
      camera.position.set(Math.cos(t) * 26, 13 + Math.sin(t * 1.4) * 2.5, Math.sin(t) * 26);
      camera.lookAt(0, 4.2, 0);
      return;
    }

    // Apply mouse / touch look deltas when playing
    if (phase === 'playing') {
      const sens = 0.0032 * sensitivity;
      runtime.cameraYaw -= inputState.lookDeltaX * sens;
      const ySign = invertY ? -1 : 1;
      runtime.cameraPitch = THREE.MathUtils.clamp(
        runtime.cameraPitch + inputState.lookDeltaY * sens * ySign,
        -0.18,
        1.12
      );
      if (inputState.zoomDelta !== 0) {
        runtime.cameraDistance = THREE.MathUtils.clamp(
          runtime.cameraDistance + inputState.zoomDelta * 0.008,
          4.2,
          14.5
        );
        inputState.zoomDelta = 0;
      }
    }
    inputState.lookDeltaX = 0;
    inputState.lookDeltaY = 0;

    // Soft lock-on camera assist when locked onto an enemy
    if (phase === 'playing' && runtime.lockedEnemyId) {
      const target = runtime.enemies.get(runtime.lockedEnemyId);
      if (target && target.state !== 'dead') {
        const dx = target.position.x - runtime.playerPos.x;
        const dz = target.position.z - runtime.playerPos.z;
        const targetYaw = Math.atan2(-dx, -dz);
        let diff = targetYaw - runtime.cameraYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        runtime.cameraYaw += diff * Math.min(1, dt * 3.5);
      }
    }

    // Watch selection zooms in slightly with dramatic angle
    const dist = phase === 'watch' ? 4.8 : runtime.cameraDistance;
    const pitch = phase === 'watch' ? 0.18 : runtime.cameraPitch;

    const horizDist = Math.cos(pitch) * dist;
    const vertOffset = Math.sin(pitch) * dist + 1.95;

    const offsetX = Math.sin(runtime.cameraYaw) * horizDist;
    const offsetZ = Math.cos(runtime.cameraYaw) * horizDist;

    desiredPos.set(
      runtime.playerPos.x + offsetX,
      runtime.playerPos.y + vertOffset,
      runtime.playerPos.z + offsetZ
    );

    // Terrain collision check so camera never clips beneath ground
    const groundAtCam = getTerrainHeight(desiredPos.x, desiredPos.z) + 0.85;
    if (desiredPos.y < groundAtCam) {
      desiredPos.y = groundAtCam;
    }

    // Camera Shake offset
    if (runtime.cameraShake > 0.005) {
      desiredPos.x += (Math.random() - 0.5) * runtime.cameraShake * 0.9;
      desiredPos.y += (Math.random() - 0.5) * runtime.cameraShake * 0.9;
      desiredPos.z += (Math.random() - 0.5) * runtime.cameraShake * 0.9;
      runtime.cameraShake = Math.max(0, runtime.cameraShake - dt * runtime.cameraShakeDecay);
    }

    camera.position.lerp(desiredPos, Math.min(1, dt * 11));

    lookTarget.set(runtime.playerPos.x, runtime.playerPos.y + 1.55, runtime.playerPos.z);
    smoothedLook.lerp(lookTarget, Math.min(1, dt * 14));
    camera.lookAt(smoothedLook);
  });

  return null;
};
