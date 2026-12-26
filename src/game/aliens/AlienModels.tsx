import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FormId } from '../core/types';
import { FORMS } from './alienData';
import { runtime } from '../core/runtime';

interface CharacterRigProps {
  form: FormId;
  previewMode?: boolean;
}

/**
 * High-detail procedural 3D Character & Alien Form Builder.
 * Every single one of the 10 Aliens + Human hero has a distinct silhouette,
 * custom anatomy (wings, horns, fins, magma plates, halos, vines, claws, boulder shoulders),
 * Alien Watch emblem, and full articulated procedural animation.
 */
export const AlienCharacterModel: React.FC<CharacterRigProps> = ({ form, previewMode = false }) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Group>(null);
  const shieldRef = useRef<THREE.Mesh>(null);

  const def = FORMS[form];
  const animPhase = useRef(0);

  const mats = useMemo(() => {
    const primary = new THREE.MeshStandardMaterial({
      color: def.primaryColor,
      roughness: form === 'titan_rock' ? 0.88 : form === 'voltex' || form === 'cosmor' ? 0.25 : 0.45,
      metalness: form === 'voltex' || form === 'cosmor' || form === 'flasher' ? 0.65 : 0.2,
    });
    const secondary = new THREE.MeshStandardMaterial({
      color: def.secondaryColor,
      roughness: 0.6,
      metalness: 0.3,
    });
    const glow = new THREE.MeshStandardMaterial({
      color: def.glowColor,
      emissive: def.glowColor,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      toneMapped: false,
    });
    const skin = new THREE.MeshStandardMaterial({
      color: '#e6b89c',
      roughness: 0.65,
      metalness: 0.05,
    });
    const watchGreen = new THREE.MeshStandardMaterial({
      color: '#00ff88',
      emissive: '#00ff88',
      emissiveIntensity: 2.6,
      roughness: 0.15,
      toneMapped: false,
    });
    const darkMetal = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.35,
      metalness: 0.8,
    });
    return { primary, secondary, glow, skin, watchGreen, darkMetal };
  }, [form, def.primaryColor, def.secondaryColor, def.glowColor]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = performance.now() * 0.001;

    if (previewMode) {
      if (rootRef.current) {
        rootRef.current.rotation.y += dt * 0.6;
        rootRef.current.position.y = Math.sin(t * 2.2) * 0.08;
      }
      if (leftWingRef.current && rightWingRef.current) {
        const flap = Math.sin(t * 4.5) * 0.25;
        leftWingRef.current.rotation.y = 0.25 + flap;
        rightWingRef.current.rotation.y = -0.25 - flap;
      }
      if (auraRef.current) {
        auraRef.current.rotation.z += dt * 1.4;
        auraRef.current.rotation.y += dt * 0.9;
      }
      return;
    }

    const nowMs = performance.now();
    const speed = runtime.playerSpeed;
    const grounded = runtime.playerGrounded;
    const action = runtime.playerAction;
    const isMoving = speed > 0.35;
    const isRunning = speed > 9.0;

    // Cloak transparency effect
    const cloaked = nowMs < runtime.playerCloakUntil;
    const hitFlash = nowMs < runtime.playerHitFlashUntil;
    mats.primary.transparent = cloaked;
    mats.primary.opacity = cloaked ? 0.32 : 1;
    mats.secondary.transparent = cloaked;
    mats.secondary.opacity = cloaked ? 0.28 : 1;
    mats.primary.emissive.set(hitFlash ? '#ff2222' : '#000000');
    mats.primary.emissiveIntensity = hitFlash ? 1.4 : 0;

    // Shield bubble
    if (shieldRef.current) {
      const shieldActive = nowMs < runtime.playerShieldUntil;
      shieldRef.current.visible = shieldActive;
      if (shieldActive) {
        shieldRef.current.rotation.y += dt * 1.6;
        const s = 1.45 + Math.sin(t * 8) * 0.05;
        shieldRef.current.scale.set(s, s, s);
      }
    }

    // Transformation scale pulse
    if (rootRef.current) {
      const baseScale = def.stats.scale;
      if (runtime.transformActive) {
        const p = runtime.transformProgress;
        const pulse = 1 + Math.sin(p * Math.PI * 5) * 0.14;
        rootRef.current.scale.setScalar(baseScale * pulse);
      } else {
        rootRef.current.scale.setScalar(baseScale);
      }
    }

    // Limb animation cadence
    const strideFreq = isRunning ? 14 : isMoving ? 9.5 : 2.2;
    animPhase.current += dt * strideFreq;
    const phase = animPhase.current;

    const swingAmp = isMoving && grounded ? (isRunning ? 0.92 : 0.62) : 0.06;
    let lLegRot = Math.sin(phase) * swingAmp;
    let rLegRot = -Math.sin(phase) * swingAmp;
    let lArmRot = -Math.sin(phase) * swingAmp * 0.85;
    let rArmRot = Math.sin(phase) * swingAmp * 0.85;
    let bodyY = isMoving && grounded ? Math.abs(Math.cos(phase)) * (isRunning ? 0.14 : 0.08) : Math.sin(t * 2.5) * 0.04;
    let bodyTiltX = isMoving ? (isRunning ? 0.18 : 0.09) : 0;
    let bodyYaw = 0;

    // Levitation for Psychon / Cosmor / Flight
    if (form === 'psychon' || runtime.playerFlying) {
      bodyY = 0.35 + Math.sin(t * 3.5) * 0.14;
      lLegRot = 0.25;
      rLegRot = -0.15;
    }

    if (!grounded && !runtime.playerFlying) {
      lLegRot = 0.45;
      rLegRot = -0.35;
      lArmRot = -0.75;
      rArmRot = -0.75;
    }

    if (action === 'attack') {
      const combo = runtime.playerCombo % 3;
      const swing = Math.sin(t * 26);
      if (combo === 1) {
        rArmRot = -1.75 + swing * 0.4;
        bodyYaw = 0.45;
      } else if (combo === 2) {
        lArmRot = -1.75 + swing * 0.4;
        bodyYaw = -0.45;
      } else {
        lArmRot = -1.85;
        rArmRot = -1.85;
        bodyTiltX = 0.28;
      }
    } else if (action === 'skill') {
      lArmRot = -1.5;
      rArmRot = -1.5;
      bodyY += 0.15;
    } else if (action === 'dodge') {
      bodyTiltX = 0.55;
      lArmRot = 0.8;
      rArmRot = 0.8;
    } else if (action === 'transform') {
      lArmRot = -2.2;
      rArmRot = -2.2;
      bodyY += 0.3;
    }

    if (bodyRef.current) {
      bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, bodyY, dt * 14);
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, bodyTiltX, dt * 12);
      bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, bodyYaw, dt * 14);
    }
    if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, lLegRot, dt * 14);
    if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, rLegRot, dt * 14);
    if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, lArmRot, dt * 16);
    if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, rArmRot, dt * 16);
    if (headRef.current) headRef.current.rotation.y = Math.sin(t * 1.4) * 0.06;

    if (leftWingRef.current && rightWingRef.current) {
      const flapSpeed = runtime.playerFlying || !grounded ? 13 : 4.2;
      const flapAmp = runtime.playerFlying || !grounded ? 0.55 : 0.18;
      const flap = Math.sin(t * flapSpeed) * flapAmp;
      leftWingRef.current.rotation.y = 0.3 + flap;
      rightWingRef.current.rotation.y = -0.3 - flap;
    }

    if (auraRef.current) {
      auraRef.current.rotation.z += dt * 1.6;
      auraRef.current.rotation.y += dt * 1.1;
    }
  });

  // Proportions tailored per species for unmistakable silhouette
  const isTitan = form === 'titan_rock';
  const isFlasher = form === 'flasher';
  const isPsychon = form === 'psychon';
  const isSkyFang = form === 'sky_fang';
  const isIgnitor = form === 'ignitor';
  const isAquabite = form === 'aquabite';
  const isVoltex = form === 'voltex';
  const isNightmare = form === 'nightmare';
  const isThorn = form === 'thorn';
  const isCosmor = form === 'cosmor';
  const isHuman = form === 'human';

  const torsoW = isTitan ? 0.92 : isIgnitor || isThorn ? 0.66 : isFlasher || isNightmare ? 0.44 : 0.54;
  const torsoH = isTitan ? 0.82 : isFlasher ? 0.66 : 0.72;
  const shoulderX = torsoW * 0.68 + (isTitan ? 0.18 : 0.06);
  const hipY = isFlasher ? 0.98 : isTitan ? 0.78 : 0.86;
  const torsoY = hipY + torsoH * 0.52;
  const headY = hipY + torsoH + (isTitan ? 0.22 : 0.28);

  return (
    <group ref={rootRef}>
      <group ref={bodyRef}>
        {/* ================= TORSO ================= */}
        <group position={[0, torsoY, 0]}>
          {/* Main sculpted chest */}
          <mesh castShadow receiveShadow material={mats.primary}>
            {isTitan ? (
              <dodecahedronGeometry args={[0.58, 0]} />
            ) : isFlasher || isNightmare ? (
              <cylinderGeometry args={[torsoW * 0.58, torsoW * 0.36, torsoH, 8]} />
            ) : (
              <cylinderGeometry args={[torsoW * 0.62, torsoW * 0.42, torsoH, 10]} />
            )}
          </mesh>

          {/* Secondary Armor / Jacket / Ribs */}
          <mesh castShadow position={[0, 0.06, 0.04]} material={mats.secondary}>
            <boxGeometry args={[torsoW * 0.86, torsoH * 0.62, 0.34]} />
          </mesh>

          {/* ALIEN WATCH CHEST EMBLEM (on all Aliens) */}
          {!isHuman && (
            <group position={[0, 0.08, 0.24]}>
              <mesh material={mats.darkMetal} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.14, 0.14, 0.05, 16]} />
              </mesh>
              <mesh material={mats.watchGreen} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.02]}>
                <cylinderGeometry args={[0.095, 0.095, 0.03, 6]} />
              </mesh>
            </group>
          )}

          {/* Species-specific Torso Anatomy */}
          {isIgnitor && (
            <>
              {/* Molten magma chest veins & blazing back vents */}
              <mesh position={[0, 0.1, 0.2]} material={mats.glow}>
                <octahedronGeometry args={[0.17, 0]} />
              </mesh>
              <mesh position={[-0.24, 0.28, -0.15]} rotation={[0.4, 0, 0.3]} material={mats.glow}>
                <coneGeometry args={[0.13, 0.48, 6]} />
              </mesh>
              <mesh position={[0.24, 0.28, -0.15]} rotation={[0.4, 0, -0.3]} material={mats.glow}>
                <coneGeometry args={[0.13, 0.48, 6]} />
              </mesh>
            </>
          )}

          {isAquabite && (
            <>
              {/* Dorsal aquatic shark fin on back */}
              <mesh position={[0, 0.14, -0.28]} rotation={[-0.5, 0, 0]} material={mats.glow}>
                <coneGeometry args={[0.16, 0.62, 4]} />
              </mesh>
              <mesh position={[0, -0.12, -0.26]} rotation={[-0.7, 0, 0]} material={mats.primary}>
                <coneGeometry args={[0.12, 0.42, 4]} />
              </mesh>
            </>
          )}

          {isTitan && (
            <>
              {/* Massive rock shoulder boulders & crystal dorsal spikes */}
              <mesh position={[-0.64, 0.28, 0]} material={mats.primary} castShadow>
                <dodecahedronGeometry args={[0.34, 0]} />
              </mesh>
              <mesh position={[0.64, 0.28, 0]} material={mats.primary} castShadow>
                <dodecahedronGeometry args={[0.34, 0]} />
              </mesh>
              <mesh position={[0, 0.34, -0.35]} rotation={[-0.4, 0, 0]} material={mats.glow}>
                <coneGeometry args={[0.18, 0.55, 5]} />
              </mesh>
              <mesh position={[-0.25, 0.15, -0.38]} rotation={[-0.5, 0, 0.25]} material={mats.secondary}>
                <coneGeometry args={[0.14, 0.42, 5]} />
              </mesh>
              <mesh position={[0.25, 0.15, -0.38]} rotation={[-0.5, 0, -0.25]} material={mats.secondary}>
                <coneGeometry args={[0.14, 0.42, 5]} />
              </mesh>
            </>
          )}

          {isFlasher && (
            <>
              {/* Sleek kinetic back thrusters & tail */}
              <mesh position={[0, -0.28, -0.45]} rotation={[1.15, 0, 0]} material={mats.secondary}>
                <coneGeometry args={[0.1, 0.85, 6]} />
              </mesh>
              <mesh position={[-0.18, 0.22, -0.24]} rotation={[0.4, 0, 0.2]} material={mats.glow}>
                <boxGeometry args={[0.08, 0.42, 0.12]} />
              </mesh>
              <mesh position={[0.18, 0.22, -0.24]} rotation={[0.4, 0, -0.2]} material={mats.glow}>
                <boxGeometry args={[0.08, 0.42, 0.12]} />
              </mesh>
            </>
          )}

          {isVoltex && (
            <>
              {/* Dual shoulder Tesla coils + electric energy conduit */}
              <group position={[-0.44, 0.35, -0.05]} rotation={[0, 0, 0.35]}>
                <mesh material={mats.darkMetal}>
                  <cylinderGeometry args={[0.09, 0.12, 0.45, 8]} />
                </mesh>
                <mesh position={[0, 0.26, 0]} material={mats.glow}>
                  <torusGeometry args={[0.12, 0.03, 8, 16]} />
                </mesh>
              </group>
              <group position={[0.44, 0.35, -0.05]} rotation={[0, 0, -0.35]}>
                <mesh material={mats.darkMetal}>
                  <cylinderGeometry args={[0.09, 0.12, 0.45, 8]} />
                </mesh>
                <mesh position={[0, 0.26, 0]} material={mats.glow}>
                  <torusGeometry args={[0.12, 0.03, 8, 16]} />
                </mesh>
              </group>
            </>
          )}

          {isNightmare && (
            <>
              {/* Shadow cloak shoulder blades & phantom mantle */}
              <mesh position={[0, -0.1, -0.24]} rotation={[0.25, 0, 0]} material={mats.secondary}>
                <coneGeometry args={[0.48, 1.05, 5]} />
              </mesh>
              <mesh position={[-0.36, 0.28, 0]} rotation={[0, 0, 0.5]} material={mats.glow}>
                <coneGeometry args={[0.1, 0.42, 4]} />
              </mesh>
              <mesh position={[0.36, 0.28, 0]} rotation={[0, 0, -0.5]} material={mats.glow}>
                <coneGeometry args={[0.1, 0.42, 4]} />
              </mesh>
            </>
          )}

          {isThorn && (
            <>
              {/* Briar thorn pauldrons & vine mantle */}
              <mesh position={[-0.45, 0.26, 0]} rotation={[0, 0, 0.55]} material={mats.primary}>
                <coneGeometry args={[0.18, 0.48, 5]} />
              </mesh>
              <mesh position={[0.45, 0.26, 0]} rotation={[0, 0, -0.55]} material={mats.primary}>
                <coneGeometry args={[0.18, 0.48, 5]} />
              </mesh>
              <mesh position={[0, 0.2, -0.28]} rotation={[-0.4, 0, 0]} material={mats.glow}>
                <coneGeometry args={[0.14, 0.52, 5]} />
              </mesh>
            </>
          )}

          {/* SKY FANG ARTICULATED WINGS */}
          {isSkyFang && (
            <>
              <group ref={leftWingRef} position={[-0.22, 0.2, -0.22]}>
                <mesh position={[-0.68, 0.16, -0.05]} rotation={[0.1, 0.15, 0.25]} material={mats.primary} castShadow>
                  <boxGeometry args={[1.35, 0.52, 0.06]} />
                </mesh>
                <mesh position={[-1.18, 0.26, -0.05]} rotation={[0, 0, -0.45]} material={mats.glow}>
                  <coneGeometry args={[0.18, 0.72, 4]} />
                </mesh>
              </group>
              <group ref={rightWingRef} position={[0.22, 0.2, -0.22]}>
                <mesh position={[0.68, 0.16, -0.05]} rotation={[0.1, -0.15, -0.25]} material={mats.primary} castShadow>
                  <boxGeometry args={[1.35, 0.52, 0.06]} />
                </mesh>
                <mesh position={[1.18, 0.26, -0.05]} rotation={[0, 0, 0.45]} material={mats.glow}>
                  <coneGeometry args={[0.18, 0.72, 4]} />
                </mesh>
              </group>
            </>
          )}

          {/* PSYCHON / COSMOR / VOLTEX ORBITING HALO RINGS */}
          {(isPsychon || isCosmor || isVoltex) && (
            <group ref={auraRef} position={[0, 0.15, -0.28]}>
              <mesh material={mats.glow}>
                <torusGeometry args={[isCosmor ? 0.85 : 0.62, 0.032, 8, 28]} />
              </mesh>
              {isCosmor && (
                <mesh rotation={[Math.PI / 3, Math.PI / 4, 0]} material={mats.primary}>
                  <torusGeometry args={[1.05, 0.024, 8, 28]} />
                </mesh>
              )}
            </group>
          )}
        </group>

        {/* ================= HEAD ================= */}
        <group ref={headRef} position={[0, headY, 0]}>
          {isHuman ? (
            <>
              <mesh castShadow material={mats.skin}>
                <sphereGeometry args={[0.22, 14, 14]} />
              </mesh>
              {/* Stylized anime/sci-fi hair */}
              <mesh position={[0, 0.1, -0.03]} material={mats.darkMetal}>
                <sphereGeometry args={[0.23, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
              </mesh>
              <mesh position={[0, 0.22, 0.08]} rotation={[0.5, 0, 0]} material={mats.darkMetal}>
                <coneGeometry args={[0.12, 0.24, 5]} />
              </mesh>
              {/* Glowing eyes */}
              <mesh position={[-0.075, 0.02, 0.19]} material={mats.watchGreen}>
                <sphereGeometry args={[0.03, 8, 8]} />
              </mesh>
              <mesh position={[0.075, 0.02, 0.19]} material={mats.watchGreen}>
                <sphereGeometry args={[0.03, 8, 8]} />
              </mesh>
            </>
          ) : (
            <>
              {/* Distinct Alien Head Shapes */}
              <mesh castShadow material={isIgnitor ? mats.glow : mats.primary}>
                {isTitan ? (
                  <dodecahedronGeometry args={[0.28, 0]} />
                ) : isPsychon ? (
                  <sphereGeometry args={[0.3, 14, 14]} />
                ) : isFlasher || isAquabite || isSkyFang ? (
                  <coneGeometry args={[0.22, 0.44, 8]} />
                ) : (
                  <octahedronGeometry args={[0.25, 1]} />
                )}
              </mesh>

              {/* Glowing Eyes / Visor */}
              <mesh position={[0, 0.04, 0.21]} material={mats.glow}>
                {isFlasher || isVoltex || isCosmor ? (
                  <boxGeometry args={[0.32, 0.08, 0.08]} />
                ) : (
                  <boxGeometry args={[0.24, 0.06, 0.08]} />
                )}
              </mesh>

              {/* Crown / Horns / Fins per alien */}
              {isIgnitor && (
                <>
                  <mesh position={[0, 0.34, 0]} material={mats.glow}>
                    <coneGeometry args={[0.16, 0.44, 6]} />
                  </mesh>
                  <mesh position={[-0.14, 0.26, -0.05]} rotation={[0, 0, 0.3]} material={mats.primary}>
                    <coneGeometry args={[0.09, 0.32, 5]} />
                  </mesh>
                  <mesh position={[0.14, 0.26, -0.05]} rotation={[0, 0, -0.3]} material={mats.primary}>
                    <coneGeometry args={[0.09, 0.32, 5]} />
                  </mesh>
                </>
              )}
              {isAquabite && (
                <mesh position={[0, 0.24, -0.14]} rotation={[-0.75, 0, 0]} material={mats.glow}>
                  <coneGeometry args={[0.1, 0.46, 4]} />
                </mesh>
              )}
              {isFlasher && (
                <mesh position={[0, 0.14, -0.22]} rotation={[-1.15, 0, 0]} material={mats.secondary}>
                  <coneGeometry args={[0.14, 0.55, 6]} />
                </mesh>
              )}
              {isPsychon && (
                <mesh position={[0, 0.12, 0.28]} material={mats.glow}>
                  <octahedronGeometry args={[0.08, 0]} />
                </mesh>
              )}
              {isSkyFang && (
                <mesh position={[0, -0.02, 0.26]} rotation={[Math.PI / 2, 0, 0]} material={mats.glow}>
                  <coneGeometry args={[0.08, 0.26, 4]} />
                </mesh>
              )}
              {isNightmare && (
                <>
                  <mesh position={[-0.18, 0.28, 0]} rotation={[0.2, 0, 0.45]} material={mats.glow}>
                    <coneGeometry args={[0.07, 0.38, 4]} />
                  </mesh>
                  <mesh position={[0.18, 0.28, 0]} rotation={[0.2, 0, -0.45]} material={mats.glow}>
                    <coneGeometry args={[0.07, 0.38, 4]} />
                  </mesh>
                </>
              )}
              {isThorn && (
                <>
                  <mesh position={[0, 0.28, 0]} material={mats.glow}>
                    <coneGeometry args={[0.12, 0.34, 5]} />
                  </mesh>
                  <mesh position={[-0.18, 0.2, 0]} rotation={[0, 0, 0.5]} material={mats.primary}>
                    <coneGeometry args={[0.08, 0.28, 4]} />
                  </mesh>
                  <mesh position={[0.18, 0.2, 0]} rotation={[0, 0, -0.5]} material={mats.primary}>
                    <coneGeometry args={[0.08, 0.28, 4]} />
                  </mesh>
                </>
              )}
              {isCosmor && (
                <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.glow}>
                  <torusGeometry args={[0.24, 0.028, 8, 20]} />
                </mesh>
              )}
            </>
          )}
        </group>

        {/* ================= LEFT ARM (WITH 3D ALIEN WATCH ON HUMAN WRIST!) ================= */}
        <group ref={leftArmRef} position={[-shoulderX, hipY + torsoH - 0.14, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow material={mats.primary}>
            <capsuleGeometry args={[isTitan ? 0.18 : 0.095, isTitan ? 0.48 : 0.42, 6, 10]} />
          </mesh>
          {/* Forearm / Hand */}
          <mesh position={[0, -0.62, 0.03]} castShadow material={isHuman ? mats.skin : mats.secondary}>
            {isTitan ? (
              <dodecahedronGeometry args={[0.24, 0]} />
            ) : (
              <sphereGeometry args={[0.11, 10, 10]} />
            )}
          </mesh>
          {/* Claws / Energy Blades */}
          {(isNightmare || isSkyFang || isAquabite || isThorn) && (
            <mesh position={[0, -0.82, 0.08]} rotation={[0.3, 0, 0]} material={mats.glow}>
              <coneGeometry args={[0.06, 0.38, 4]} />
            </mesh>
          )}
          {/* THE ALIEN WATCH ON HUMAN HERO'S LEFT WRIST */}
          {isHuman && (
            <group position={[0, -0.46, 0]}>
              <mesh material={mats.darkMetal}>
                <cylinderGeometry args={[0.125, 0.125, 0.14, 16]} />
              </mesh>
              {/* Watch Glowing Circular Dial */}
              <mesh position={[-0.08, 0, 0.07]} rotation={[0, -0.6, Math.PI / 2]} material={mats.watchGreen}>
                <cylinderGeometry args={[0.075, 0.075, 0.05, 16]} />
              </mesh>
            </group>
          )}
        </group>

        {/* ================= RIGHT ARM ================= */}
        <group ref={rightArmRef} position={[shoulderX, hipY + torsoH - 0.14, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow material={mats.primary}>
            <capsuleGeometry args={[isTitan ? 0.18 : 0.095, isTitan ? 0.48 : 0.42, 6, 10]} />
          </mesh>
          <mesh position={[0, -0.62, 0.03]} castShadow material={isHuman ? mats.skin : mats.secondary}>
            {isTitan ? (
              <dodecahedronGeometry args={[0.24, 0]} />
            ) : (
              <sphereGeometry args={[0.11, 10, 10]} />
            )}
          </mesh>
          {(isNightmare || isSkyFang || isAquabite || isThorn) && (
            <mesh position={[0, -0.82, 0.08]} rotation={[0.3, 0, 0]} material={mats.glow}>
              <coneGeometry args={[0.06, 0.38, 4]} />
            </mesh>
          )}
          {(isIgnitor || isVoltex || isCosmor) && (
            <mesh position={[0, -0.64, 0.04]} material={mats.glow}>
              <octahedronGeometry args={[0.14, 0]} />
            </mesh>
          )}
        </group>

        {/* ================= LEGS (OR PSYCHON ENERGY TAIL) ================= */}
        {isPsychon ? (
          <group position={[0, hipY - 0.24, 0]}>
            <mesh material={mats.secondary}>
              <coneGeometry args={[0.34, 0.72, 10]} />
            </mesh>
            <mesh position={[0, -0.45, 0]} material={mats.glow}>
              <torusGeometry args={[0.26, 0.04, 8, 20]} />
            </mesh>
          </group>
        ) : (
          <>
            <group ref={leftLegRef} position={[-torsoW * 0.32, hipY, 0]}>
              <mesh position={[0, -0.38, 0]} castShadow material={mats.secondary}>
                <capsuleGeometry args={[isTitan ? 0.18 : 0.105, isFlasher ? 0.62 : 0.48, 6, 10]} />
              </mesh>
              <mesh position={[0, -0.76, 0.08]} castShadow material={isFlasher ? mats.glow : mats.darkMetal}>
                <boxGeometry args={[isTitan ? 0.32 : 0.18, 0.16, 0.32]} />
              </mesh>
            </group>
            <group ref={rightLegRef} position={[torsoW * 0.32, hipY, 0]}>
              <mesh position={[0, -0.38, 0]} castShadow material={mats.secondary}>
                <capsuleGeometry args={[isTitan ? 0.18 : 0.105, isFlasher ? 0.62 : 0.48, 6, 10]} />
              </mesh>
              <mesh position={[0, -0.76, 0.08]} castShadow material={isFlasher ? mats.glow : mats.darkMetal}>
                <boxGeometry args={[isTitan ? 0.32 : 0.18, 0.16, 0.32]} />
              </mesh>
            </group>
          </>
        )}
      </group>

      {/* Active Energy Shield Sphere */}
      {!previewMode && (
        <mesh ref={shieldRef} visible={false} position={[0, 1.15, 0]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshStandardMaterial
            color={def.glowColor}
            emissive={def.glowColor}
            emissiveIntensity={1.2}
            transparent
            opacity={0.28}
            wireframe
          />
        </mesh>
      )}
    </group>
  );
};
