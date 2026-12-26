import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { AlienId, AnimationStateKey, FormId } from '../core/types';
import { FORMS } from './alienData';
import { runtime } from '../core/runtime';
import { alienModelLoader } from '../assets/AlienModelLoader';
import { AlienAnimationController } from '../animations/AlienAnimationController';

interface CharacterRigProps {
  form: FormId;
  previewMode?: boolean;
}

/**
 * Ben Tennyson (Classic Kid Hero) wearing the Classic Omnitrix on his left wrist.
 */
const BenTennysonModel: React.FC<{ previewMode?: boolean }> = ({ previewMode = false }) => {
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const animPhase = useRef(0);

  const mats = useMemo(
    () => ({
      shirtWhite: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 }),
      shirtStripe: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 }),
      pantsGreen: new THREE.MeshStandardMaterial({ color: '#3f5a36', roughness: 0.72 }),
      skin: new THREE.MeshStandardMaterial({ color: '#ecc0a1', roughness: 0.62 }),
      hairBrown: new THREE.MeshStandardMaterial({ color: '#4a2e19', roughness: 0.75 }),
      eyeGreen: new THREE.MeshStandardMaterial({
        color: '#22c55e',
        emissive: '#16a34a',
        emissiveIntensity: 0.6,
      }),
      omnitrixBody: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.75 }),
      omnitrixGreen: new THREE.MeshStandardMaterial({
        color: '#39ff14',
        emissive: '#39ff14',
        emissiveIntensity: 2.6,
        toneMapped: false,
      }),
      sneaker: new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.6 }),
    }),
    []
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = performance.now() * 0.001;
    if (previewMode) {
      if (bodyRef.current) {
        bodyRef.current.rotation.y += dt * 0.6;
        bodyRef.current.position.y = Math.sin(t * 2.2) * 0.05;
      }
      return;
    }

    const speed = runtime.playerSpeed;
    const grounded = runtime.playerGrounded;
    const isMoving = speed > 0.35;
    const isRunning = speed > 8.5;
    const action = runtime.playerAction;

    animPhase.current += dt * (isRunning ? 14 : isMoving ? 9.5 : 2.2);
    const p = animPhase.current;
    const amp = isMoving && grounded ? (isRunning ? 0.88 : 0.58) : 0.05;

    let lLeg = Math.sin(p) * amp;
    let rLeg = -Math.sin(p) * amp;
    let lArm = -Math.sin(p) * amp * 0.85;
    let rArm = Math.sin(p) * amp * 0.85;
    let bobY = isMoving && grounded ? Math.abs(Math.cos(p)) * 0.1 : Math.sin(t * 2.4) * 0.03;

    if (!grounded) {
      lLeg = 0.45;
      rLeg = -0.35;
      lArm = -0.7;
      rArm = -0.7;
    }
    if (action === 'attack') {
      rArm = -1.75;
    } else if (action === 'transform') {
      // Iconic Omnitrix wrist slam pose!
      lArm = -1.35;
      rArm = -1.35;
    }

    if (bodyRef.current) bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, bobY, dt * 14);
    if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, lLeg, dt * 14);
    if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, rLeg, dt * 14);
    if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, lArm, dt * 15);
    if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, rArm, dt * 15);
    if (headRef.current) headRef.current.rotation.y = Math.sin(t * 1.4) * 0.05;
  });

  return (
    <group ref={bodyRef} scale={0.92}>
      {/* Classic White/Black-Stripe T-Shirt Torso */}
      <group position={[0, 1.18, 0]}>
        <mesh castShadow material={mats.shirtWhite}>
          <cylinderGeometry args={[0.26, 0.22, 0.66, 10]} />
        </mesh>
        {/* Iconic vertical black center stripe */}
        <mesh position={[0, 0, 0.21]} material={mats.shirtStripe}>
          <boxGeometry args={[0.14, 0.65, 0.08]} />
        </mesh>
        <mesh position={[0, 0, -0.21]} material={mats.shirtStripe}>
          <boxGeometry args={[0.14, 0.65, 0.08]} />
        </mesh>
      </group>

      {/* Head + Classic Brown Hair + Green Eyes */}
      <group ref={headRef} position={[0, 1.75, 0]}>
        <mesh castShadow material={mats.skin}>
          <sphereGeometry args={[0.21, 14, 14]} />
        </mesh>
        <mesh position={[0, 0.08, -0.02]} material={mats.hairBrown}>
          <sphereGeometry args={[0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        </mesh>
        <mesh position={[0.06, 0.2, 0.09]} rotation={[0.45, 0, -0.2]} material={mats.hairBrown}>
          <coneGeometry args={[0.09, 0.2, 5]} />
        </mesh>
        <mesh position={[-0.07, 0.02, 0.18]} material={mats.eyeGreen}>
          <sphereGeometry args={[0.032, 8, 8]} />
        </mesh>
        <mesh position={[0.07, 0.02, 0.18]} material={mats.eyeGreen}>
          <sphereGeometry args={[0.032, 8, 8]} />
        </mesh>
      </group>

      {/* Left Arm + CLASSIC OMNITRIX ON WRIST */}
      <group ref={leftArmRef} position={[-0.35, 1.44, 0]}>
        <mesh position={[0, -0.1, 0]} castShadow material={mats.shirtStripe}>
          <cylinderGeometry args={[0.09, 0.085, 0.22, 8]} />
        </mesh>
        <mesh position={[0, -0.34, 0]} castShadow material={mats.skin}>
          <capsuleGeometry args={[0.072, 0.34, 6, 8]} />
        </mesh>
        {/* CLASSIC OMNITRIX WATCH */}
        <group position={[0, -0.44, 0]}>
          <mesh material={mats.omnitrixBody}>
            <cylinderGeometry args={[0.115, 0.115, 0.17, 16]} />
          </mesh>
          <mesh position={[-0.075, 0, 0.06]} rotation={[0, -0.6, Math.PI / 2]} material={mats.omnitrixGreen}>
            <cylinderGeometry args={[0.072, 0.072, 0.05, 16]} />
          </mesh>
        </group>
      </group>

      {/* Right Arm */}
      <group ref={rightArmRef} position={[0.35, 1.44, 0]}>
        <mesh position={[0, -0.1, 0]} castShadow material={mats.shirtStripe}>
          <cylinderGeometry args={[0.09, 0.085, 0.22, 8]} />
        </mesh>
        <mesh position={[0, -0.34, 0]} castShadow material={mats.skin}>
          <capsuleGeometry args={[0.072, 0.34, 6, 8]} />
        </mesh>
      </group>

      {/* Classic Green Cargo Pants & Sneakers */}
      <group ref={leftLegRef} position={[-0.14, 0.84, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow material={mats.pantsGreen}>
          <capsuleGeometry args={[0.095, 0.44, 6, 8]} />
        </mesh>
        <mesh position={[0, -0.72, 0.06]} castShadow material={mats.sneaker}>
          <boxGeometry args={[0.16, 0.14, 0.28]} />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.14, 0.84, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow material={mats.pantsGreen}>
          <capsuleGeometry args={[0.095, 0.44, 6, 8]} />
        </mesh>
        <mesh position={[0, -0.72, 0.06]} castShadow material={mats.sneaker}>
          <boxGeometry args={[0.16, 0.14, 0.28]} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Transparent Omnitrix Missing-Asset Hologram Marker.
 * Shown ONLY when the user has not yet placed `public/assets/aliens/<id>/model.glb`.
 * Never pretends to be a fake replacement model — clearly communicates the missing file path
 * while keeping physics, colliders, combat, and gameplay 100% functional!
 */
const MissingAssetHologram: React.FC<{ alienId: AlienId; previewMode?: boolean }> = ({
  alienId,
  previewMode = false,
}) => {
  const def = FORMS[alienId];
  const ringRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (ringRef.current) ringRef.current.rotation.z += dt * 1.4;
    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 1.2;
    }
  });

  const height = Math.max(0.75, (def.collider.halfHeight + def.collider.radius) * 1.85);
  const radius = Math.max(0.28, def.collider.radius * 1.25);

  return (
    <group>
      {/* Holographic Omnitrix Bounding Wireframe matching the alien's real collider height */}
      <mesh ref={coreRef} position={[0, height * 0.52, 0]}>
        <cylinderGeometry args={[radius * 0.72, radius * 0.88, height * 0.88, 8, 1, true]} />
        <meshBasicMaterial
          color={def.glowColor}
          wireframe
          transparent
          opacity={0.78}
          toneMapped={false}
        />
      </mesh>
      {/* Ground Omnitrix Hologram Pad */}
      <mesh ref={ringRef} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.8, radius * 1.15, 24]} />
        <meshBasicMaterial color="#39ff14" side={THREE.DoubleSide} toneMapped={false} />
      </mesh>

      {!previewMode && (
        <Html position={[0, height + 0.45, 0]} center distanceFactor={13} occlude={false}>
          <div
            style={{
              background: 'rgba(10, 14, 28, 0.92)',
              border: '1px solid #f59e0b',
              borderRadius: 8,
              padding: '4px 10px',
              textAlign: 'center',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              boxShadow: '0 0 14px rgba(245, 158, 11, 0.35)',
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 900, color: '#f59e0b', letterSpacing: '0.06em' }}>
              MISSING ASSET • {def.name.toUpperCase()}
            </div>
            <div style={{ fontSize: 9, color: '#cbd5e1', fontFamily: 'monospace' }}>
              public{def.modelConfig.modelPath}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};

/**
 * Renders the user's real GLB/GLTF Alien Model from AlienModelLoader cache
 * with embedded Skeleton/AnimationMixer, or shows MissingAssetHologram if file is absent.
 */
const DynamicClassicAlienModel: React.FC<{ alienId: AlienId; previewMode?: boolean }> = ({
  alienId,
  previewMode = false,
}) => {
  const containerRef = useRef<THREE.Group>(null);
  const shieldRef = useRef<THREE.Mesh>(null);
  const animCtrlRef = useRef<AlienAnimationController | null>(null);
  const [loaderVersion, setLoaderVersion] = useState(() => alienModelLoader.getVersion());

  useEffect(() => {
    const unsub = alienModelLoader.subscribe(() => {
      setLoaderVersion(alienModelLoader.getVersion());
    });
    alienModelLoader.loadAlienModel(alienId);
    return unsub;
  }, [alienId]);

  const diag = alienModelLoader.getDiagnostics(alienId);
  const effectiveCfg = alienModelLoader.getEffectiveConfig(alienId);

  const clonedScene = useMemo(() => {
    if (diag.status !== 'LOADED') return null;
    return alienModelLoader.cloneCachedScene(alienId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alienId, diag.status, diag.lastCheckedAt]);

  // Attach AnimationController whenever a loaded GLB/GLTF scene mounts
  useEffect(() => {
    if (animCtrlRef.current) {
      animCtrlRef.current.dispose();
      animCtrlRef.current = null;
    }
    if (!clonedScene) return;
    const cached = alienModelLoader.getCached(alienId);
    if (!cached) return;

    const ctrl = new AlienAnimationController(
      clonedScene,
      cached.animations,
      effectiveCfg.animationMapping
    );
    animCtrlRef.current = ctrl;
    ctrl.play(previewMode ? 'idle' : 'transform', 0.12);

    return () => {
      ctrl.dispose();
      animCtrlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clonedScene, alienId, previewMode]);

  // Keep custom animation mapping live-synced from Dev Asset Manager
  useEffect(() => {
    if (animCtrlRef.current) {
      animCtrlRef.current.updateMapping(effectiveCfg.animationMapping);
    }
  }, [effectiveCfg.animationMapping, loaderVersion]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = performance.now() * 0.001;

    if (animCtrlRef.current) {
      if (!previewMode) {
        let desiredAnim: AnimationStateKey = 'idle';
        if (runtime.playerAction === 'transform') desiredAnim = 'transform';
        else if (runtime.playerAction === 'skill') desiredAnim = 'skill';
        else if (runtime.playerAction === 'attack') {
          desiredAnim = runtime.playerCombo % 2 === 0 ? 'attack_02' : 'attack_01';
        } else if (runtime.playerInWater && FORMS[alienId].stats.canSwim) desiredAnim = 'swim';
        else if (runtime.playerFlying) desiredAnim = 'fly';
        else if (!runtime.playerGrounded) desiredAnim = runtime.playerVel.y > 0.2 ? 'jump' : 'fall';
        else if (runtime.playerSpeed > 10.5) desiredAnim = 'sprint';
        else if (runtime.playerSpeed > 5.5) desiredAnim = 'run';
        else if (runtime.playerSpeed > 0.35) desiredAnim = 'walk';
        else desiredAnim = 'idle';

        animCtrlRef.current.play(desiredAnim);
      } else {
        animCtrlRef.current.play('idle');
      }
      animCtrlRef.current.update(dt);
    }

    if (containerRef.current) {
      if (previewMode) {
        containerRef.current.rotation.y = effectiveCfg.rotationOffset[1] + t * 0.55;
      } else {
        containerRef.current.rotation.set(
          effectiveCfg.rotationOffset[0],
          effectiveCfg.rotationOffset[1],
          effectiveCfg.rotationOffset[2]
        );
        // Gentle non-destructive locomotion bob ONLY if the loaded model has no animation clips
        if (clonedScene && (!animCtrlRef.current || !animCtrlRef.current.hasAnyClips())) {
          const moving = runtime.playerSpeed > 0.4;
          const bob = moving ? Math.abs(Math.sin(t * 11)) * 0.1 : Math.sin(t * 2.5) * 0.03;
          containerRef.current.position.y = effectiveCfg.positionOffset[1] + bob;
        } else {
          containerRef.current.position.set(...effectiveCfg.positionOffset);
        }
      }
    }

    // Apply Ghostfreak intangibility / cloak opacity cleanly on user's model materials
    if (clonedScene && !previewMode) {
      const now = performance.now();
      const translucent = now < runtime.playerCloakUntil || now < runtime.playerIntangibleUntil;
      clonedScene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mats = Array.isArray((obj as THREE.Mesh).material)
            ? ((obj as THREE.Mesh).material as THREE.Material[])
            : [(obj as THREE.Mesh).material as THREE.Material];
          mats.forEach((m) => {
            if (!m) return;
            if (translucent) {
              m.transparent = true;
              m.opacity = 0.34;
            } else if (m.opacity === 0.34) {
              m.opacity = 1;
            }
          });
        }
      });
    }

    // Shield bubble (Diamondhead Crystal Shield / Upgrade Assimilation)
    if (shieldRef.current && !previewMode) {
      const active = performance.now() < runtime.playerShieldUntil;
      shieldRef.current.visible = active;
      if (active) {
        shieldRef.current.rotation.y += dt * 1.5;
      }
    }
  });

  const def = FORMS[alienId];

  if (!clonedScene) {
    return (
      <group>
        <MissingAssetHologram alienId={alienId} previewMode={previewMode} />
        {!previewMode && (
          <mesh ref={shieldRef} visible={false} position={[0, 1.1, 0]}>
            <icosahedronGeometry args={[1.4, 1]} />
            <meshBasicMaterial color={def.glowColor} wireframe transparent opacity={0.35} />
          </mesh>
        )}
      </group>
    );
  }

  return (
    <group>
      <group
        ref={containerRef}
        position={effectiveCfg.positionOffset}
        rotation={effectiveCfg.rotationOffset}
        scale={effectiveCfg.scale}
      >
        <primitive object={clonedScene} />
      </group>

      {!previewMode && (
        <mesh ref={shieldRef} visible={false} position={[0, Math.max(0.8, def.collider.halfHeight * 1.8), 0]}>
          <icosahedronGeometry args={[Math.max(0.9, def.collider.radius * 3.1), 1]} />
          <meshBasicMaterial color={def.glowColor} wireframe transparent opacity={0.35} />
        </mesh>
      )}
    </group>
  );
};

export const AlienCharacterModel: React.FC<CharacterRigProps> = ({ form, previewMode = false }) => {
  if (form === 'human') {
    return <BenTennysonModel previewMode={previewMode} />;
  }
  return <DynamicClassicAlienModel alienId={form} previewMode={previewMode} />;
};
