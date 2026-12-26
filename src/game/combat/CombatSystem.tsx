import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { AbilityDef } from '../core/types';
import { FORMS } from '../aliens/alienData';
import { runtime, spawnParticles, spawnShockwave, triggerCameraShake } from '../core/runtime';
import { useGameStore } from '../../stores/useGameStore';
import { audioManager } from '../audio/AudioManager';

const MAX_PROJECTILE_MESHES = 36;

/**
 * Executes a player ability (Normal Attack, Skill 1, Skill 2, Ultimate) with real world impact:
 * melee arcs, projectiles, triple waves, piercing cosmic beams, AoE shockwaves,
 * dashes, telekinesis pulls, root traps, shields, stealth cloaks, and heals.
 */
export function executePlayerAbility(
  ability: AbilityDef,
  comboMultiplier = 1,
  onVelocityBoost?: (vx: number, vy: number, vz: number) => void
) {
  const store = useGameStore.getState();
  if (!store.isAbilityReady(ability.id)) return false;
  if (ability.energyCost > 0 && !store.consumeEnergy(ability.energyCost)) return false;

  store.setCooldown(ability.id, ability.cooldown);

  const now = performance.now();
  runtime.playerAction = ability.key === 'F' ? 'attack' : 'skill';
  runtime.playerActionUntil = now + (ability.isUltimate ? 650 : 320);

  const form = store.currentForm;
  const formDef = FORMS[form];
  const baseDamage = Math.round(ability.damage * comboMultiplier);
  const cloakBonus = now < runtime.playerCloakUntil ? 1.5 : 1;
  const dmg = Math.round(baseDamage * cloakBonus);

  // Compute aiming direction (auto-aim toward locked target or facing direction)
  const forward = new THREE.Vector3(Math.sin(runtime.playerYaw), 0, Math.cos(runtime.playerYaw)).normalize();
  if (runtime.lockedEnemyId) {
    const locked = runtime.enemies.get(runtime.lockedEnemyId);
    if (locked && locked.state !== 'dead') {
      const toTarget = new THREE.Vector3().subVectors(locked.position, runtime.playerPos);
      toTarget.y = 0;
      if (toTarget.lengthSq() > 0.1) {
        forward.copy(toTarget.normalize());
        runtime.playerYaw = Math.atan2(forward.x, forward.z);
      }
    }
  }

  const origin = runtime.playerPos.clone().add(new THREE.Vector3(0, 1.35, 0));

  if (ability.key === 'F') {
    audioManager.playAttack(runtime.playerCombo);
  } else {
    audioManager.playSkill(Boolean(ability.isUltimate));
  }

  const elemMap: Record<string, typeof runtime.projectiles[number]['effectType']> = {
    FIRE: 'fire',
    WATER: 'water',
    EARTH: 'earth',
    SPEED: 'speed',
    PSYCHIC: 'psychic',
    AIR: 'air',
    ELECTRIC: 'electric',
    SHADOW: 'shadow',
    NATURE: 'nature',
    COSMIC: 'cosmic',
  };
  const effectType = elemMap[formDef.element] || 'cosmic';

  switch (ability.type) {
    case 'melee': {
      const hitPos = origin.clone().addScaledVector(forward, 1.8);
      spawnParticles([hitPos.x, hitPos.y, hitPos.z], ability.color, 14, 6, 0.2);
      triggerCameraShake(form === 'titan_rock' ? 0.3 : 0.12);
      applyAreaDamage(hitPos, ability.range, dmg, ability.color, form === 'titan_rock' ? 9 : 4.5, form === 'titan_rock' ? 0.5 : 0);
      break;
    }

    case 'projectile': {
      const isTriple = ability.id === 'ignitor_inferno_wave';
      const angles = isTriple ? [-0.28, 0, 0.28] : [0];
      for (const a of angles) {
        const dir = forward.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
        runtime.projectiles.push({
          id: runtime.nextProjectileId++,
          owner: 'player',
          position: origin.clone().addScaledVector(dir, 1.2),
          velocity: dir.multiplyScalar(form === 'voltex' || form === 'sky_fang' ? 36 : 28),
          color: ability.color,
          radius: isTriple ? 0.65 : 0.55,
          damage: dmg,
          life: 1.4,
          maxLife: 1.4,
          effectType,
          aoeRadius: form === 'ignitor' ? 3.2 : 0,
          stunDuration: form === 'voltex' ? 0.45 : 0,
          hitIds: new Set(),
        });
      }
      spawnParticles([origin.x + forward.x, origin.y, origin.z + forward.z], ability.color, 10, 5, 0.16);
      break;
    }

    case 'beam': {
      // Piercing high-speed Cosmic Beam burst
      runtime.projectiles.push({
        id: runtime.nextProjectileId++,
        owner: 'player',
        position: origin.clone().addScaledVector(forward, 1.4),
        velocity: forward.clone().multiplyScalar(48),
        color: ability.color,
        radius: 0.9,
        damage: dmg,
        life: 0.9,
        maxLife: 0.9,
        effectType: 'cosmic',
        piercing: true,
        hitIds: new Set(),
      });
      triggerCameraShake(0.22);
      spawnParticles([origin.x + forward.x, origin.y, origin.z + forward.z], '#e0f2fe', 18, 7, 0.2);
      break;
    }

    case 'dash': {
      const dashSpeed = ability.id === 'nightmare_teleport' ? 34 : 26;
      onVelocityBoost?.(forward.x * dashSpeed, 2.8, forward.z * dashSpeed);
      runtime.playerInvulnUntil = now + 450;
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.5, runtime.playerPos.z], 5.5, ability.color, 0.4, 0.6);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 22, 8, 0.22);
      triggerCameraShake(0.28);
      applyAreaDamage(
        runtime.playerPos.clone().addScaledVector(forward, 3.5),
        6.5,
        dmg,
        ability.color,
        8,
        0.4
      );
      break;
    }

    case 'flight': {
      onVelocityBoost?.(forward.x * 10, 17, forward.z * 10);
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.3, runtime.playerPos.z], ability.range, ability.color, 0.55, 0.6);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 26, 9, 0.24);
      applyAreaDamage(runtime.playerPos, ability.range, dmg, ability.color, 8, 0.35);
      break;
    }

    case 'shield': {
      runtime.playerShieldUntil = now + 6500;
      if (form === 'aquabite') {
        store.healPlayer(Math.round(store.maxHp * 0.16));
      }
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.6, runtime.playerPos.z], ability.range, ability.color, 0.5, 1.0);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 24, 6, 0.2);
      applyAreaDamage(runtime.playerPos, ability.range, dmg, ability.color, 7, 0.3);
      store.pushToast(`${ability.name} ทำงาน!`, 'ลดความเสียหาย 65% เป็นเวลา 6.5 วินาที', ability.color);
      break;
    }

    case 'cloak': {
      runtime.playerCloakUntil = now + 6000;
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.5, runtime.playerPos.z], ability.range, ability.color, 0.45, 0.8);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 26, 7, 0.2);
      applyAreaDamage(runtime.playerPos, ability.range, dmg, ability.color, 5, 0.4);
      store.pushToast(`${ability.name}!`, 'พรางตัว 6 วินาที + ดาเมจโจมตี +50%', ability.color);
      break;
    }

    case 'heal': {
      const healAmt = Math.round(store.maxHp * 0.38);
      store.healPlayer(healAmt);
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.3, runtime.playerPos.z], 7.5, ability.color, 0.65, 0.8);
      store.pushToast('Nature Regeneration!', `ฟื้นฟู HP +${healAmt}`, ability.color);
      break;
    }

    case 'trap': {
      // Telekinesis pull or Root Trap snare
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.3, runtime.playerPos.z], ability.range, ability.color, 0.65, 0.7);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 30, 9, 0.24);
      triggerCameraShake(0.35);
      applyAreaDamage(runtime.playerPos, ability.range, dmg, ability.color, form === 'psychon' ? -9 : 2, 2.2);
      break;
    }

    case 'aoe': {
      const isUlt = Boolean(ability.isUltimate);
      spawnShockwave(
        [runtime.playerPos.x, runtime.playerPos.y + 0.4, runtime.playerPos.z],
        ability.range,
        ability.color,
        isUlt ? 0.9 : 0.6,
        isUlt ? 1.8 : 0.85
      );
      spawnParticles(
        [origin.x, origin.y + 0.5, origin.z],
        ability.color,
        isUlt ? 54 : 28,
        isUlt ? 14 : 9,
        isUlt ? 0.34 : 0.24
      );
      triggerCameraShake(isUlt ? 0.95 : 0.42);
      applyAreaDamage(
        runtime.playerPos,
        ability.range,
        dmg,
        ability.color,
        isUlt ? 14 : 8,
        isUlt ? 1.6 : 0.75
      );
      if (form === 'thorn' && isUlt) {
        store.healPlayer(Math.round(store.maxHp * 0.28));
      }
      if (isUlt) {
        store.pushToast(`ULTIMATE: ${ability.name}!`, '', ability.color);
      }
      break;
    }
  }

  return true;
}

function applyAreaDamage(
  center: THREE.Vector3,
  radius: number,
  damage: number,
  color: string,
  knockbackForce: number,
  stunSeconds: number
) {
  const store = useGameStore.getState();
  const now = performance.now();
  runtime.enemies.forEach((er, id) => {
    if (er.state === 'dead') return;
    const dist = er.position.distanceTo(center);
    if (dist <= radius + (er.isBoss ? 2.2 : 1.0)) {
      const isCrit = Math.random() < 0.22;
      store.damageEnemy(id, damage, isCrit);
      // Knockback / Telekinesis pull
      const dir = new THREE.Vector3().subVectors(er.position, center);
      dir.y = 0;
      if (dir.lengthSq() > 0.01) {
        dir.normalize();
        const kb = er.isBoss ? knockbackForce * 0.35 : knockbackForce;
        er.velocity.x += dir.x * kb;
        er.velocity.z += dir.z * kb;
      }
      if (stunSeconds > 0) {
        er.stunUntil = Math.max(er.stunUntil, now + stunSeconds * (er.isBoss ? 450 : 1000));
      }
      spawnParticles([er.position.x, er.position.y + 1.2, er.position.z], color, 8, 5, 0.18);
    }
  });
}

/**
 * Renders active projectiles (player + enemy) & floating 3D damage numbers.
 */
export const CombatSystem: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const floatingDamages = useGameStore((s) => s.floatingDamages);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const pool = useMemo(() => new Array(MAX_PROJECTILE_MESHES).fill(null), []);

  useFrame((_, rawDelta) => {
    if (phase !== 'playing') return;
    const dt = Math.min(rawDelta, 0.05);
    const store = useGameStore.getState();
    const now = performance.now();

    for (let i = runtime.projectiles.length - 1; i >= 0; i--) {
      const p = runtime.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        runtime.projectiles.splice(i, 1);
        continue;
      }

      p.position.addScaledVector(p.velocity, dt);

      if (p.owner === 'player') {
        let consumed = false;
        runtime.enemies.forEach((er, id) => {
          if (consumed || er.state === 'dead' || p.hitIds.has(id)) return;
          const hitDist = er.isBoss ? 2.8 : 1.45;
          const dx = er.position.x - p.position.x;
          const dy = er.position.y + 1.2 - p.position.y;
          const dz = er.position.z - p.position.z;
          if (dx * dx + dy * dy + dz * dz <= (hitDist + p.radius) ** 2) {
            p.hitIds.add(id);
            const isCrit = Math.random() < 0.2;
            store.damageEnemy(id, p.damage, isCrit);
            if (p.stunDuration) {
              er.stunUntil = Math.max(er.stunUntil, now + p.stunDuration * 1000);
            }
            if (p.aoeRadius && p.aoeRadius > 0) {
              spawnShockwave([p.position.x, p.position.y, p.position.z], p.aoeRadius, p.color, 0.35, 0.5);
              applyAreaDamage(p.position, p.aoeRadius, Math.round(p.damage * 0.55), p.color, 5, 0);
            }
            if (!p.piercing) {
              consumed = true;
            }
          }
        });
        if (consumed) {
          runtime.projectiles.splice(i, 1);
        }
      } else {
        // Enemy projectile hitting player
        const dx = runtime.playerPos.x - p.position.x;
        const dy = runtime.playerPos.y + 1.1 - p.position.y;
        const dz = runtime.playerPos.z - p.position.z;
        if (dx * dx + dy * dy + dz * dz <= (1.1 + p.radius) ** 2) {
          store.damagePlayer(p.damage);
          runtime.projectiles.splice(i, 1);
        }
      }
    }

    // Sync mesh pool to active projectiles
    for (let i = 0; i < MAX_PROJECTILE_MESHES; i++) {
      const m = meshRefs.current[i];
      if (!m) continue;
      const p = runtime.projectiles[i];
      if (!p) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      m.position.copy(p.position);
      const isBeam = p.effectType === 'cosmic' && p.piercing;
      m.scale.set(p.radius, p.radius, isBeam ? p.radius * 3.8 : p.radius * 1.4);
      if (p.velocity.lengthSq() > 0.1) {
        m.lookAt(
          p.position.x + p.velocity.x,
          p.position.y + p.velocity.y,
          p.position.z + p.velocity.z
        );
      }
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.color.set(p.color);
    }
  });

  return (
    <group>
      {pool.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meshRefs.current[i] = el;
          }}
          visible={false}
        >
          <octahedronGeometry args={[0.65, 1]} />
          <meshBasicMaterial color="#00ff88" toneMapped={false} />
        </mesh>
      ))}

      {/* Floating Damage Numbers */}
      {floatingDamages.map((d) => (
        <Html key={d.id} position={d.position} center distanceFactor={14} occlude={false}>
          <div
            style={{
              color: d.color,
              fontWeight: 900,
              fontSize: d.isCrit ? '20px' : '15px',
              textShadow: '0 2px 8px rgba(0,0,0,0.95)',
              pointerEvents: 'none',
              userSelect: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {d.isCrit ? `CRIT ${d.amount}!` : d.amount}
          </div>
        </Html>
      ))}
    </group>
  );
};
