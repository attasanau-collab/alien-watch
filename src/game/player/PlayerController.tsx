import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { AlienCharacterModel } from '../aliens/AlienModels';
import { FORMS } from '../aliens/alienData';
import { WORLD_RADIUS } from '../core/constants';
import { getTerrainHeight, getZoneAt } from '../core/worldHeight';
import { isInWaterBasin, runtime, spawnParticles } from '../core/runtime';
import { clearAllInputs, inputState, resetInputPresses } from '../../stores/useInputStore';
import { useGameStore } from '../../stores/useGameStore';
import { executePlayerAbility } from '../combat/CombatSystem';
import { audioManager } from '../audio/AudioManager';

export const PlayerController: React.FC = () => {
  const rbRef = useRef<RapierRigidBody>(null);
  const visualRef = useRef<THREE.Group>(null);

  const currentForm = useGameStore((s) => s.currentForm);
  const formDef = FORMS[currentForm];
  const collider = formDef.collider;

  const jumpsRemaining = useRef(1);
  const footstepTimer = useRef(0);
  const autoSaveTimer = useRef(0);
  const dodgeCooldown = useRef(0);

  // Global keyboard & mouse listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const store = useGameStore.getState();
      const code = e.code;

      if (code === 'KeyM' && (store.phase === 'playing' || store.phase === 'paused' || store.phase === 'asset_manager')) {
        if (store.phase === 'asset_manager') {
          store.closeAssetManager();
        } else {
          store.openAssetManager();
        }
        return;
      }

      if (code === 'Escape') {
        if (store.phase === 'asset_manager') {
          store.closeAssetManager();
        } else if (store.phase === 'watch') {
          store.closeWatchWheel();
        } else if (store.phase === 'playing') {
          if (document.pointerLockElement) document.exitPointerLock();
          store.setPhase('paused');
        } else if (store.phase === 'paused') {
          store.setPhase('playing');
        } else if (store.phase === 'dialogue') {
          store.advanceDialogue();
        }
        return;
      }

      if (code === 'KeyQ') {
        if (store.phase === 'playing') {
          store.openWatchWheel();
        } else if (store.phase === 'watch') {
          store.closeWatchWheel();
        }
        return;
      }

      if (store.phase === 'watch') {
        if (code === 'ArrowRight' || code === 'KeyD') store.rotateWatchIndex(1);
        if (code === 'ArrowLeft' || code === 'KeyA') store.rotateWatchIndex(-1);
        if (code === 'Enter' || code === 'Space') {
          const targetId = store.unlockedAliens[store.selectedWatchIndex];
          if (targetId) store.transformTo(targetId);
        }
        return;
      }

      if (store.phase === 'dialogue') {
        if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
          store.advanceDialogue();
        }
        return;
      }

      if (store.phase !== 'playing') return;

      switch (code) {
        case 'KeyW':
        case 'ArrowUp':
          inputState.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          inputState.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          inputState.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          inputState.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          inputState.sprint = true;
          break;
        case 'Space':
          e.preventDefault();
          if (!inputState.jump) inputState.jumpPressed = true;
          inputState.jump = true;
          break;
        case 'KeyF':
          inputState.attackPressed = true;
          break;
        case 'Digit1':
          inputState.skill1Pressed = true;
          break;
        case 'Digit2':
          inputState.skill2Pressed = true;
          break;
        case 'KeyR':
        case 'Digit3':
          inputState.ultimatePressed = true;
          break;
        case 'KeyE':
          inputState.interactPressed = true;
          break;
        case 'KeyC':
        case 'ControlLeft':
          inputState.dodgePressed = true;
          break;
        case 'Tab':
          e.preventDefault();
          inputState.lockOnPressed = true;
          break;
        case 'KeyH':
          store.revertToHuman(true);
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          inputState.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          inputState.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          inputState.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          inputState.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          inputState.sprint = false;
          break;
        case 'Space':
          inputState.jump = false;
          break;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (useGameStore.getState().phase !== 'playing') return;
      if (document.pointerLockElement || inputState.isMouseDragging) {
        inputState.lookDeltaX += e.movementX;
        inputState.lookDeltaY += e.movementY;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (useGameStore.getState().phase !== 'playing') return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, input, select, .ui-interactive')) return;
      if (e.button === 0) {
        inputState.isMouseDragging = true;
      }
      if (e.button === 2) {
        inputState.attackPressed = true;
      }
    };

    const onMouseUp = () => {
      inputState.isMouseDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      const store = useGameStore.getState();
      if (store.phase === 'watch') {
        store.rotateWatchIndex(e.deltaY > 0 ? 1 : -1);
      } else if (store.phase === 'playing') {
        inputState.zoomDelta += e.deltaY;
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (useGameStore.getState().phase === 'playing') {
        e.preventDefault();
      }
    };

    const onBlur = () => clearAllInputs();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const store = useGameStore.getState();
    const rb = rbRef.current;

    // Handle explicit teleport ONLY on New Game / Continue / Respawn (NEVER on transformation!)
    if (rb && runtime.pendingTeleport) {
      const [tx, ty, tz] = runtime.pendingTeleport;
      const safeY = Math.max(ty, getTerrainHeight(tx, tz) + 1.6);
      rb.setTranslation({ x: tx, y: safeY, z: tz }, true);
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      runtime.playerPos.set(tx, safeY + collider.visualYOffset, tz);
      runtime.pendingTeleport = null;
    }

    if (store.phase !== 'playing') {
      if (rb) {
        const vel = rb.linvel();
        rb.setLinvel({ x: vel.x * 0.82, y: vel.y, z: vel.z * 0.82 }, true);
      }
      resetInputPresses();
      return;
    }

    store.tickGame(dt);

    autoSaveTimer.current += dt;
    if (autoSaveTimer.current >= 30) {
      autoSaveTimer.current = 0;
      store.saveGame(true);
    }

    if (!rb) return;

    const tPos = rb.translation();
    const vel = rb.linvel();
    const groundY = getTerrainHeight(tPos.x, tPos.z);
    const halfSpan = collider.halfHeight + collider.radius;
    const feetY = tPos.y - halfSpan;

    // Safety floor clamp so changing collider size (e.g. Grey Matter <-> Four Arms) never clips through ground!
    if (feetY < groundY - 0.5) {
      rb.setTranslation({ x: tPos.x, y: groundY + halfSpan + 0.12, z: tPos.z }, true);
      if (vel.y < 0) rb.setLinvel({ x: vel.x, y: 0, z: vel.z }, true);
    }

    const distOrigin = Math.hypot(tPos.x, tPos.z);
    if (distOrigin > WORLD_RADIUS - 8) {
      const scale = (WORLD_RADIUS - 8) / distOrigin;
      rb.setTranslation({ x: tPos.x * scale, y: tPos.y, z: tPos.z * scale }, true);
    }

    const inWater = isInWaterBasin(tPos.x, tPos.z);
    runtime.playerInWater = inWater;

    const grounded = feetY <= groundY + 0.4 && vel.y <= 0.65;
    runtime.playerGrounded = grounded;
    if (grounded) {
      jumpsRemaining.current = formDef.stats.canDoubleJump ? 2 : 1;
      runtime.playerFlying = false;
    }

    let inX = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0) + inputState.joyX;
    let inZ = (inputState.backward ? 1 : 0) - (inputState.forward ? 1 : 0) + inputState.joyY;
    const mag = Math.hypot(inX, inZ);
    if (mag > 1) {
      inX /= mag;
      inZ /= mag;
    }

    const camYaw = runtime.cameraYaw;
    const sinY = Math.sin(camYaw);
    const cosY = Math.cos(camYaw);
    const moveX = inX * cosY + inZ * sinY;
    const moveZ = -inX * sinY + inZ * cosY;

    const isSprinting = inputState.sprint || mag > 0.92;
    const waterMult = inWater ? (formDef.stats.canSwim ? formDef.stats.swimSpeedMultiplier ?? 1.8 : 0.72) : 1;
    const targetSpeed = formDef.stats.speed * (isSprinting ? formDef.stats.sprintMultiplier : 1) * waterMult;

    let nextVx = vel.x;
    let nextVy = vel.y;
    let nextVz = vel.z;

    if (mag > 0.08) {
      const accel = grounded ? 14 : 6.5;
      nextVx = THREE.MathUtils.lerp(vel.x, moveX * targetSpeed, Math.min(1, dt * accel));
      nextVz = THREE.MathUtils.lerp(vel.z, moveZ * targetSpeed, Math.min(1, dt * accel));

      const desiredYaw = Math.atan2(moveX, moveZ);
      let yawDiff = desiredYaw - runtime.playerYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      runtime.playerYaw += yawDiff * Math.min(1, dt * 13);
    } else {
      const drag = grounded ? 12 : 2.5;
      nextVx = THREE.MathUtils.lerp(vel.x, 0, Math.min(1, dt * drag));
      nextVz = THREE.MathUtils.lerp(vel.z, 0, Math.min(1, dt * drag));
    }

    // Jump / Double Jump / Flight (Stinkfly, Ghostfreak, Heatblast Fire Propulsion)
    if (inputState.jumpPressed) {
      if (jumpsRemaining.current > 0) {
        nextVy = formDef.stats.jumpForce;
        jumpsRemaining.current -= 1;
        audioManager.playJump();
        spawnParticles([tPos.x, feetY + 0.2, tPos.z], formDef.glowColor, 10, 4, 0.16);
      } else if (formDef.stats.canFly) {
        runtime.playerFlying = !runtime.playerFlying;
      }
    }

    if (formDef.stats.canFly && inputState.jump && !grounded) {
      runtime.playerFlying = true;
      nextVy = THREE.MathUtils.lerp(nextVy, 5.5, dt * 6);
    } else if (runtime.playerFlying && formDef.stats.canFly) {
      nextVy = THREE.MathUtils.lerp(nextVy, 0.4, dt * 5);
    }

    // Dodge Roll
    if (inputState.dodgePressed && performance.now() > dodgeCooldown.current) {
      dodgeCooldown.current = performance.now() + 1100;
      const fx = Math.sin(runtime.playerYaw);
      const fz = Math.cos(runtime.playerYaw);
      nextVx = fx * 20;
      nextVz = fz * 20;
      nextVy = Math.max(nextVy, 2.5);
      runtime.playerInvulnUntil = performance.now() + 450;
      runtime.playerAction = 'dodge';
      runtime.playerActionUntil = performance.now() + 340;
      audioManager.playJump();
      spawnParticles([tPos.x, feetY + 0.5, tPos.z], formDef.glowColor, 14, 5, 0.18);
    }

    // Lock-on Toggle (Tab)
    if (inputState.lockOnPressed) {
      if (runtime.lockedEnemyId) {
        runtime.lockedEnemyId = null;
        store.setLockedTarget(null);
      } else {
        let bestId: string | null = null;
        let bestDist = 36;
        runtime.enemies.forEach((er, id) => {
          if (er.state === 'dead') return;
          const d = er.position.distanceTo(runtime.playerPos);
          if (d < bestDist) {
            bestDist = d;
            bestId = id;
          }
        });
        runtime.lockedEnemyId = bestId;
        if (bestId) {
          const enemyInfo = store.enemies.find((e) => e.id === bestId);
          if (enemyInfo) {
            store.setLockedTarget(enemyInfo.name, enemyInfo.hp / enemyInfo.maxHp);
          }
        }
      }
    }

    if (runtime.lockedEnemyId) {
      const eInfo = store.enemies.find((e) => e.id === runtime.lockedEnemyId);
      if (!eInfo || !eInfo.alive) {
        runtime.lockedEnemyId = null;
        store.setLockedTarget(null);
      } else {
        store.setLockedTarget(eInfo.name, eInfo.hp / eInfo.maxHp);
      }
    }

    const applyBoost = (bx: number, by: number, bz: number) => {
      nextVx = bx;
      nextVy = by;
      nextVz = bz;
    };

    if (inputState.attackPressed) {
      const nowPerf = performance.now();
      if (nowPerf > runtime.playerComboResetAt) {
        runtime.playerCombo = 1;
      } else {
        runtime.playerCombo = (runtime.playerCombo % 3) + 1;
      }
      runtime.playerComboResetAt = nowPerf + 1400;
      store.setCombo(runtime.playerCombo);
      const comboMult = 1 + (runtime.playerCombo - 1) * 0.15;
      executePlayerAbility(formDef.abilities[0], comboMult, applyBoost);
    } else if (inputState.skill1Pressed) {
      executePlayerAbility(formDef.abilities[1], 1, applyBoost);
    } else if (inputState.skill2Pressed) {
      executePlayerAbility(formDef.abilities[2], 1, applyBoost);
    } else if (inputState.ultimatePressed) {
      executePlayerAbility(formDef.ultimate, 1, applyBoost);
    }

    rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);

    runtime.playerPos.set(tPos.x, feetY, tPos.z);
    runtime.playerVel.set(nextVx, nextVy, nextVz);
    runtime.playerSpeed = Math.hypot(nextVx, nextVz);

    if (performance.now() > runtime.playerActionUntil) {
      if (inWater && formDef.stats.canSwim) {
        runtime.playerAction = 'swim';
      } else if (runtime.playerFlying) {
        runtime.playerAction = 'fly';
      } else if (!grounded) {
        runtime.playerAction = nextVy > 0 ? 'jump' : 'fall';
      } else if (runtime.playerSpeed > 11) {
        runtime.playerAction = 'sprint';
      } else if (runtime.playerSpeed > 6.5) {
        runtime.playerAction = 'run';
      } else if (runtime.playerSpeed > 0.4) {
        runtime.playerAction = 'walk';
      } else {
        runtime.playerAction = 'idle';
      }
    }

    if (grounded && runtime.playerSpeed > 1.2) {
      footstepTimer.current -= dt;
      if (footstepTimer.current <= 0) {
        audioManager.playFootstep();
        footstepTimer.current = runtime.playerSpeed > 9 ? 0.25 : 0.42;
      }
    }

    if (visualRef.current) {
      visualRef.current.rotation.y = runtime.playerYaw;
    }

    const zoneNow = getZoneAt(tPos.x, tPos.z);
    if (zoneNow !== store.currentZone) {
      store.enterZone(zoneNow);
    }

    resetInputPresses();
  });

  return (
    <RigidBody
      ref={rbRef}
      colliders={false}
      mass={1}
      type="dynamic"
      position={[0, 2, 14]}
      enabledRotations={[false, false, false]}
      linearDamping={0.4}
    >
      {/* Dynamic Per-Alien Collider (e.g. tiny for Grey Matter, colossal for Four Arms!) */}
      <CapsuleCollider key={currentForm} args={[collider.halfHeight, collider.radius]} />
      <group ref={visualRef} position={[0, collider.visualYOffset, 0]}>
        <AlienCharacterModel form={currentForm} />
      </group>
    </RigidBody>
  );
};
