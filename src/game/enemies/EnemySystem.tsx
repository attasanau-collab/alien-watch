import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { EnemyState } from '../core/types';
import { BOSS_META } from './enemyData';
import { EnemyRuntime, runtime, spawnParticles, spawnShockwave, triggerCameraShake } from '../core/runtime';
import { getTerrainHeight } from '../core/worldHeight';
import { useGameStore } from '../../stores/useGameStore';

interface EnemyUnitProps {
  enemy: EnemyState;
}

const EnemyUnit: React.FC<EnemyUnitProps> = ({ enemy }) => {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const lockRingRef = useRef<THREE.Mesh>(null);

  const isBoss = Boolean(enemy.isBoss);
  const bossMeta = enemy.bossId ? BOSS_META[enemy.bossId] : null;

  // Colors & dimensions per enemy type / boss
  const style = useMemo(() => {
    if (bossMeta) {
      return {
        primary: bossMeta.color,
        secondary: '#120c1d',
        glow: bossMeta.glowColor,
        scale: enemy.bossId === 'void_sovereign' ? 2.65 : 2.35,
      };
    }
    switch (enemy.type) {
      case 'scout':
        return { primary: '#ef4444', secondary: '#1f1621', glow: '#f97316', scale: 0.92 };
      case 'soldier':
        return { primary: '#dc2626', secondary: '#18181b', glow: '#fb7185', scale: 1.12 };
      case 'heavy_brute':
        return { primary: '#991b1b', secondary: '#271515', glow: '#f59e0b', scale: 1.55 };
      case 'flying_creature':
        return { primary: '#7c3aed', secondary: '#1e1033', glow: '#e879f9', scale: 1.08 };
      case 'ranged_attacker':
        return { primary: '#0ea5e9', secondary: '#0c1e35', glow: '#38bdf8', scale: 1.05 };
      case 'elite_guardian':
      default:
        return { primary: '#a21caf', secondary: '#160d26', glow: '#f0abfc', scale: 1.48 };
    }
  }, [enemy.type, enemy.bossId, bossMeta]);

  // Register enemy runtime entry
  useEffect(() => {
    const startPos = new THREE.Vector3(...enemy.spawnPos);
    const er: EnemyRuntime = {
      id: enemy.id,
      position: startPos.clone(),
      velocity: new THREE.Vector3(),
      rotationY: 0,
      stunUntil: 0,
      hitFlashUntil: 0,
      attackCooldown: 1.2 + Math.random(),
      state: enemy.alive ? 'patrol' : 'dead',
      patrolTarget: startPos.clone(),
      animTime: Math.random() * 10,
      isBoss,
    };
    runtime.enemies.set(enemy.id, er);
    return () => {
      runtime.enemies.delete(enemy.id);
    };
  }, [enemy.id, isBoss]);

  // Sync alive state on respawn or death
  useEffect(() => {
    const er = runtime.enemies.get(enemy.id);
    if (!er) return;
    if (enemy.alive && er.state === 'dead') {
      er.state = 'patrol';
      er.position.set(...enemy.spawnPos);
      er.velocity.set(0, 0, 0);
    } else if (!enemy.alive) {
      er.state = 'dead';
    }
  }, [enemy.alive, enemy.id, enemy.spawnPos]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const store = useGameStore.getState();
    const er = runtime.enemies.get(enemy.id);
    if (!er || !groupRef.current) return;

    if (!enemy.alive) {
      groupRef.current.visible = false;
      er.state = 'dead';
      return;
    }

    groupRef.current.visible = true;
    er.animTime += dt;

    if (store.phase !== 'playing') {
      groupRef.current.position.copy(er.position);
      return;
    }

    const now = performance.now();
    // Apply XLR8 Hyper-Speed Slow-Motion effect to all enemy AI & movement!
    const aiDt = now < runtime.slowMoUntil ? dt * runtime.slowMoFactor : dt;

    const playerPos = runtime.playerPos;
    const dx = playerPos.x - er.position.x;
    const dz = playerPos.z - er.position.z;
    const distToPlayer = Math.hypot(dx, dz);
    const playerCloaked = now < runtime.playerCloakUntil || now < runtime.playerIntangibleUntil;

    // Boss engagement range detection
    if (isBoss && enemy.bossId) {
      if (distToPlayer < 36 && store.activeBossId !== enemy.bossId) {
        store.setActiveBoss(enemy.bossId);
      } else if (distToPlayer > 52 && store.activeBossId === enemy.bossId) {
        store.setActiveBoss(null);
      }
    }

    // Apply knockback velocity decay
    er.position.x += er.velocity.x * aiDt;
    er.position.z += er.velocity.z * aiDt;
    er.velocity.multiplyScalar(Math.max(0, 1 - aiDt * 6));

    const detectRange = isBoss ? 34 : 23;
    const attackRange =
      enemy.type === 'ranged_attacker' || enemy.type === 'flying_creature'
        ? 15
        : isBoss
        ? 5.2
        : 2.7;

    if (now < er.stunUntil) {
      er.state = 'stunned';
    } else if (!playerCloaked && distToPlayer < detectRange) {
      // Retreat briefly if low HP (ranged/scout only)
      const lowHpRetreat =
        !isBoss &&
        (enemy.type === 'ranged_attacker' || enemy.type === 'scout') &&
        enemy.hp < enemy.maxHp * 0.25 &&
        distToPlayer < 8;

      if (lowHpRetreat) {
        er.state = 'retreat';
        const nx = -dx / Math.max(0.01, distToPlayer);
        const nz = -dz / Math.max(0.01, distToPlayer);
        er.position.x += nx * enemy.speed * 0.85 * aiDt;
        er.position.z += nz * enemy.speed * 0.85 * aiDt;
        er.rotationY = Math.atan2(nx, nz);
      } else if (distToPlayer > attackRange) {
        er.state = 'chase';
        const nx = dx / Math.max(0.01, distToPlayer);
        const nz = dz / Math.max(0.01, distToPlayer);
        const phaseSpeedMult = isBoss && (enemy.phase ?? 1) >= 2 ? 1.32 : 1;
        er.position.x += nx * enemy.speed * phaseSpeedMult * aiDt;
        er.position.z += nz * enemy.speed * phaseSpeedMult * aiDt;
        er.rotationY = Math.atan2(nx, nz);
      } else {
        er.state = 'attack';
        er.rotationY = Math.atan2(dx, dz);
      }

      // Attack execution
      er.attackCooldown -= aiDt;
      if (er.attackCooldown <= 0 && distToPlayer <= (isBoss ? 22 : attackRange + 1.2)) {
        const isPhase2 = isBoss && (enemy.phase ?? 1) >= 2;

        if (isBoss) {
          // Multi-pattern Boss AI!
          const roll = Math.random();
          if (distToPlayer < 6.5 && roll < 0.5) {
            // Boss Heavy AoE Slam
            spawnShockwave([er.position.x, er.position.y + 0.4, er.position.z], 11, style.glow, 0.7, 1.1);
            spawnParticles([er.position.x, er.position.y + 1.5, er.position.z], style.primary, 28, 9, 0.28);
            triggerCameraShake(0.45);
            if (distToPlayer < 9.5) {
              store.damagePlayer(enemy.damage * (isPhase2 ? 1.35 : 1));
            }
          } else {
            // Boss Radial Energy Barrage
            const count = isPhase2 ? 7 : 4;
            const baseAngle = Math.atan2(dx, dz);
            for (let k = 0; k < count; k++) {
              const spread = (k - (count - 1) / 2) * 0.26;
              const a = baseAngle + spread;
              runtime.projectiles.push({
                id: runtime.nextProjectileId++,
                owner: 'enemy',
                position: new THREE.Vector3(er.position.x, er.position.y + 2.4, er.position.z),
                velocity: new THREE.Vector3(Math.sin(a) * 18, 0, Math.cos(a) * 18),
                color: style.glow,
                radius: 0.65,
                damage: Math.round(enemy.damage * (isPhase2 ? 1.2 : 0.9)),
                life: 2.2,
                maxLife: 2.2,
                effectType: 'enemy',
                hitIds: new Set(),
              });
            }
          }
          er.attackCooldown = isPhase2 ? 1.65 : 2.3;
        } else if (enemy.type === 'ranged_attacker' || enemy.type === 'flying_creature') {
          const dir = new THREE.Vector3(dx, playerPos.y + 1 - (er.position.y + 1.2), dz).normalize();
          runtime.projectiles.push({
            id: runtime.nextProjectileId++,
            owner: 'enemy',
            position: new THREE.Vector3(er.position.x, er.position.y + 1.3, er.position.z),
            velocity: dir.multiplyScalar(17),
            color: style.glow,
            radius: 0.42,
            damage: enemy.damage,
            life: 2.0,
            maxLife: 2.0,
            effectType: 'enemy',
            hitIds: new Set(),
          });
          er.attackCooldown = 2.0 + Math.random() * 0.6;
        } else if (distToPlayer <= attackRange + 1.2) {
          // Melee Strike
          store.damagePlayer(enemy.damage);
          spawnParticles([playerPos.x, playerPos.y + 1, playerPos.z], style.glow, 10, 5, 0.16);
          er.attackCooldown = 1.45 + Math.random() * 0.4;
        }
      }
    } else {
      // Patrol around spawn point
      er.state = 'patrol';
      const distSpawn = Math.hypot(
        er.patrolTarget.x - er.position.x,
        er.patrolTarget.z - er.position.z
      );
      if (distSpawn < 1.5) {
        const a = Math.random() * Math.PI * 2;
        const r = 4 + Math.random() * 8;
        er.patrolTarget.set(enemy.spawnPos[0] + Math.cos(a) * r, 0, enemy.spawnPos[2] + Math.sin(a) * r);
      } else {
        const px = er.patrolTarget.x - er.position.x;
        const pz = er.patrolTarget.z - er.position.z;
        const nx = px / distSpawn;
        const nz = pz / distSpawn;
        er.position.x += nx * enemy.speed * 0.35 * dt;
        er.position.z += nz * enemy.speed * 0.35 * dt;
        er.rotationY = Math.atan2(nx, nz);
      }
    }

    // Clamp to terrain elevation (flying creatures hover above terrain)
    const groundY = getTerrainHeight(er.position.x, er.position.z);
    const hoverOffset =
      enemy.type === 'flying_creature'
        ? 3.2 + Math.sin(er.animTime * 3.5) * 0.5
        : enemy.bossId === 'void_sovereign'
        ? 1.2 + Math.sin(er.animTime * 2.5) * 0.45
        : 0;
    er.position.y = groundY + hoverOffset;

    groupRef.current.position.copy(er.position);
    groupRef.current.rotation.y = er.rotationY;

    // Idle/Chase bobbing & hit flash wobble
    if (bodyRef.current) {
      const stunned = er.state === 'stunned';
      const bob = Math.sin(er.animTime * (er.state === 'chase' ? 10 : 3.5)) * 0.1;
      bodyRef.current.position.y = bob;
      bodyRef.current.rotation.z = stunned ? Math.sin(er.animTime * 22) * 0.22 : 0;
    }

    // Lock-on target reticle (or Wildmutt Sensory Tracking highlight!)
    if (lockRingRef.current) {
      const isLocked = runtime.lockedEnemyId === enemy.id;
      const isTracked = now < runtime.trackingUntil;
      lockRingRef.current.visible = isLocked || isTracked;
      if (isLocked || isTracked) {
        lockRingRef.current.rotation.z += dt * 3;
        const mat = lockRingRef.current.material as THREE.MeshBasicMaterial;
        mat.color.set(isLocked ? '#facc15' : '#f97316');
      }
    }
  });

  const hpPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));

  return (
    <group ref={groupRef} position={enemy.spawnPos}>
      <group ref={bodyRef} scale={style.scale}>
        {/* Torso / Core */}
        <mesh position={[0, 1.15, 0]} castShadow>
          {enemy.type === 'heavy_brute' || isBoss ? (
            <dodecahedronGeometry args={[0.68, 0]} />
          ) : enemy.type === 'flying_creature' ? (
            <octahedronGeometry args={[0.52, 0]} />
          ) : (
            <cylinderGeometry args={[0.42, 0.28, 0.95, 8]} />
          )}
          <meshStandardMaterial color={style.primary} roughness={0.45} metalness={0.4} />
        </mesh>

        {/* Head & Glowing Alien Eyes */}
        <mesh position={[0, 1.9, 0]} castShadow>
          <octahedronGeometry args={[0.32, 1]} />
          <meshStandardMaterial color={style.secondary} roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.94, 0.26]}>
          <boxGeometry args={[0.36, 0.1, 0.1]} />
          <meshBasicMaterial color={style.glow} toneMapped={false} />
        </mesh>

        {/* Distinct Silhouette Features per Enemy / Boss */}
        {enemy.type === 'flying_creature' ? (
          <>
            <mesh position={[-0.95, 1.3, 0]} rotation={[0, 0, 0.25]}>
              <boxGeometry args={[1.35, 0.1, 0.55]} />
              <meshStandardMaterial color={style.primary} emissive={style.glow} emissiveIntensity={0.4} />
            </mesh>
            <mesh position={[0.95, 1.3, 0]} rotation={[0, 0, -0.25]}>
              <boxGeometry args={[1.35, 0.1, 0.55]} />
              <meshStandardMaterial color={style.primary} emissive={style.glow} emissiveIntensity={0.4} />
            </mesh>
          </>
        ) : (
          <>
            {/* Arms */}
            <mesh position={[-0.64, 1.1, 0.1]} rotation={[0.3, 0, 0.15]} castShadow>
              <capsuleGeometry args={[0.14, 0.58, 4, 8]} />
              <meshStandardMaterial color={style.secondary} roughness={0.5} />
            </mesh>
            <mesh position={[0.64, 1.1, 0.1]} rotation={[0.3, 0, -0.15]} castShadow>
              <capsuleGeometry args={[0.14, 0.58, 4, 8]} />
              <meshStandardMaterial color={style.secondary} roughness={0.5} />
            </mesh>
            {/* Legs */}
            <mesh position={[-0.25, 0.42, 0]} castShadow>
              <capsuleGeometry args={[0.14, 0.55, 4, 8]} />
              <meshStandardMaterial color={style.secondary} roughness={0.6} />
            </mesh>
            <mesh position={[0.25, 0.42, 0]} castShadow>
              <capsuleGeometry args={[0.14, 0.55, 4, 8]} />
              <meshStandardMaterial color={style.secondary} roughness={0.6} />
            </mesh>
          </>
        )}

        {/* Boss Crown, Horns & Floating Halo Ring */}
        {isBoss && (
          <>
            <mesh position={[-0.36, 2.35, 0]} rotation={[0, 0, 0.35]}>
              <coneGeometry args={[0.14, 0.72, 5]} />
              <meshStandardMaterial color={style.glow} emissive={style.glow} emissiveIntensity={2.0} toneMapped={false} />
            </mesh>
            <mesh position={[0.36, 2.35, 0]} rotation={[0, 0, -0.35]}>
              <coneGeometry args={[0.14, 0.72, 5]} />
              <meshStandardMaterial color={style.glow} emissive={style.glow} emissiveIntensity={2.0} toneMapped={false} />
            </mesh>
            <mesh position={[0, 1.4, -0.55]}>
              <torusGeometry args={[1.15, 0.08, 8, 28]} />
              <meshBasicMaterial color={style.glow} toneMapped={false} />
            </mesh>
          </>
        )}
      </group>

      {/* Lock-on Ring */}
      <mesh ref={lockRingRef} visible={false} position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[isBoss ? 2.6 : 1.15, isBoss ? 3.0 : 1.38, 24]} />
        <meshBasicMaterial color="#facc15" side={THREE.DoubleSide} toneMapped={false} />
      </mesh>

      {/* Overhead Health Bar (shown when damaged or boss) */}
      {(enemy.hp < enemy.maxHp || isBoss) && (
        <Html position={[0, isBoss ? 6.8 : 2.6 * style.scale, 0]} center distanceFactor={16} occlude={false}>
          <div
            style={{
              width: isBoss ? '130px' : '72px',
              pointerEvents: 'none',
              userSelect: 'none',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: isBoss ? '11px' : '9px',
                fontWeight: 800,
                color: isBoss ? style.glow : '#f8fafc',
                textShadow: '0 1px 4px #000',
                marginBottom: '2px',
                whiteSpace: 'nowrap',
              }}
            >
              {enemy.name}
            </div>
            <div
              style={{
                height: isBoss ? '7px' : '5px',
                background: 'rgba(0,0,0,0.75)',
                borderRadius: '4px',
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              <div
                style={{
                  width: `${hpPct}%`,
                  height: '100%',
                  background: isBoss ? style.primary : '#ef4444',
                  transition: 'width 0.15s ease-out',
                }}
              />
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};

export const EnemySystem: React.FC = () => {
  const enemies = useGameStore((s) => s.enemies);
  return (
    <group>
      {enemies.map((enemy) => (
        <EnemyUnit key={enemy.id} enemy={enemy} />
      ))}
    </group>
  );
};
