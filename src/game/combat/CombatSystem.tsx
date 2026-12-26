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

export const TECH_TERMINALS: { id: string; position: [number, number, number]; label: string }[] = [
  { id: 'term_city', position: [14, 0, -10], label: 'Nova Tech Console' },
  { id: 'term_forest', position: [-60, 1.5, -35], label: 'Crystal Relay Terminal' },
  { id: 'term_ruins', position: [72, 4.2, 68], label: 'Ancient Galvan Terminal' },
];

/**
 * Executes Ben 10 Classic Alien abilities (Basic, Secondary, Special, Ultimate)
 * with authentic powers: Heatblast fireballs & propulsion, Wildmutt sensory tracking,
 * Diamondhead shields & spikes, XLR8 slow-motion, Grey Matter tech hacking,
 * Four Arms ground slam & super jump, Stinkfly acid slime & flight,
 * Ripjaws bite & aquatic surge, Upgrade tech assimilation & optic beam,
 * Ghostfreak intangibility & possession.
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
  runtime.playerActionUntil = now + (ability.isUltimate ? 650 : 340);

  const form = store.currentForm;
  const formDef = FORMS[form];
  const baseDamage = Math.round(ability.damage * comboMultiplier);
  const stealthBonus = now < runtime.playerCloakUntil || now < runtime.playerIntangibleUntil ? 1.45 : 1;
  const waterBonus = form === 'ripjaws' && runtime.playerInWater ? 1.3 : 1;
  const dmg = Math.round(baseDamage * stealthBonus * waterBonus);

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

  const origin = runtime.playerPos.clone().add(new THREE.Vector3(0, form === 'greymatter' ? 0.55 : 1.35, 0));

  if (ability.key === 'F') {
    audioManager.playAttack(runtime.playerCombo);
  } else {
    audioManager.playSkill(Boolean(ability.isUltimate));
  }

  const elemMap: Record<string, (typeof runtime.projectiles)[number]['effectType']> = {
    FIRE: 'fire',
    CRYSTAL: 'crystal',
    SPEED: 'speed',
    INTELLECT: 'tech',
    FLIGHT: 'slime',
    AQUATIC: 'aquatic',
    TECH: 'tech',
    GHOST: 'ghost',
  };
  const effectType = elemMap[formDef.element] || 'tech';

  switch (ability.type) {
    case 'melee':
    case 'bite': {
      const isHeavy = form === 'fourarms' || ability.type === 'bite';
      const hitPos = origin.clone().addScaledVector(forward, isHeavy ? 2.1 : 1.7);
      spawnParticles([hitPos.x, hitPos.y, hitPos.z], ability.color, isHeavy ? 20 : 14, 6.5, 0.22);
      triggerCameraShake(form === 'fourarms' ? 0.34 : 0.14);
      applyAreaDamage(
        hitPos,
        ability.range,
        dmg,
        ability.color,
        form === 'fourarms' ? 10 : 5,
        form === 'fourarms' ? 0.65 : ability.type === 'bite' ? 0.45 : 0
      );
      break;
    }

    case 'projectile':
    case 'slime': {
      const isTriple = ability.id === 'heatblast_fire_blast';
      const angles = isTriple ? [-0.28, 0, 0.28] : [0];
      for (const a of angles) {
        const dir = forward.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
        runtime.projectiles.push({
          id: runtime.nextProjectileId++,
          owner: 'player',
          position: origin.clone().addScaledVector(dir, 1.2),
          velocity: dir.multiplyScalar(form === 'diamondhead' ? 35 : 28),
          color: ability.color,
          radius: isTriple ? 0.65 : ability.type === 'slime' ? 0.6 : 0.52,
          damage: dmg,
          life: ability.duration || 1.35,
          maxLife: ability.duration || 1.35,
          effectType: ability.type === 'slime' ? 'slime' : effectType,
          aoeRadius: form === 'heatblast' ? 3.5 : 0,
          stunDuration: ability.type === 'slime' ? 1.2 : 0,
          hitIds: new Set(),
        });
      }
      spawnParticles([origin.x + forward.x, origin.y, origin.z + forward.z], ability.color, 10, 5, 0.16);
      break;
    }

    case 'beam': {
      runtime.projectiles.push({
        id: runtime.nextProjectileId++,
        owner: 'player',
        position: origin.clone().addScaledVector(forward, 1.4),
        velocity: forward.clone().multiplyScalar(48),
        color: ability.color,
        radius: 0.85,
        damage: dmg,
        life: 0.9,
        maxLife: 0.9,
        effectType: 'tech',
        piercing: true,
        hitIds: new Set(),
      });
      triggerCameraShake(0.22);
      spawnParticles([origin.x + forward.x, origin.y, origin.z + forward.z], '#39ff14', 18, 7, 0.2);
      break;
    }

    case 'dash': {
      const speedMult = form === 'xlr8' ? 35 : form === 'ripjaws' && runtime.playerInWater ? 34 : 26;
      onVelocityBoost?.(forward.x * speedMult, 2.8, forward.z * speedMult);
      runtime.playerInvulnUntil = now + 480;
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.5, runtime.playerPos.z], 5.5, ability.color, 0.4, 0.6);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 22, 8, 0.22);
      triggerCameraShake(0.28);
      applyAreaDamage(runtime.playerPos.clone().addScaledVector(forward, 3.5), 6.8, dmg, ability.color, 8, 0.45);
      break;
    }

    case 'flight':
    case 'super_jump': {
      const liftY = ability.type === 'super_jump' ? 21 : 17;
      onVelocityBoost?.(forward.x * 11, liftY, forward.z * 11);
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.3, runtime.playerPos.z], ability.range, ability.color, 0.55, 0.65);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 28, 9, 0.24);
      triggerCameraShake(0.32);
      applyAreaDamage(runtime.playerPos, ability.range, dmg, ability.color, 9, 0.45);
      break;
    }

    case 'shield': {
      runtime.playerShieldUntil = now + ability.duration * 1000;
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.6, runtime.playerPos.z], ability.range, ability.color, 0.5, 1.0);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 24, 6, 0.2);
      applyAreaDamage(runtime.playerPos, ability.range, dmg, ability.color, 8, 0.4);
      store.pushToast(`${ability.name} ทำงาน!`, `ลดความเสียหาย 70% เป็นเวลา ${ability.duration} วินาที`, ability.color);
      break;
    }

    case 'crystal_spike': {
      const targetPos = runtime.playerPos.clone().addScaledVector(forward, 5.5);
      spawnShockwave([targetPos.x, targetPos.y + 0.3, targetPos.z], ability.range * 0.7, ability.color, 0.65, 2.2);
      spawnParticles([targetPos.x, targetPos.y + 1.2, targetPos.z], ability.color, 34, 10, 0.28);
      triggerCameraShake(0.42);
      applyAreaDamage(targetPos, ability.range * 0.75, dmg, ability.color, 6, 1.5);
      break;
    }

    case 'track': {
      // Wildmutt Sensory Tracking Pulse
      runtime.trackingUntil = now + ability.duration * 1000;
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.4, runtime.playerPos.z], ability.range * 0.7, ability.color, 0.85, 0.5);
      applyAreaDamage(runtime.playerPos, 9, dmg, ability.color, 4, 0.4);
      store.pushToast(
        'WILDMUTT SENSORY TRACKING!',
        `ตรวจจับศัตรูทั้งหมดและเพิ่มดาเมจ +25% เป็นเวลา ${ability.duration} วินาที`,
        ability.color
      );
      break;
    }

    case 'slowmo': {
      // XLR8 Hyper-Speed Slow-Motion!
      runtime.slowMoUntil = now + ability.duration * 1000;
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.4, runtime.playerPos.z], ability.range, ability.color, 0.8, 1.2);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 42, 12, 0.26);
      triggerCameraShake(ability.isUltimate ? 0.75 : 0.35);
      applyAreaDamage(runtime.playerPos, ability.range * 0.8, dmg, ability.color, 10, 0.9);
      store.pushToast(
        ability.isUltimate ? 'XLR8 MACH CYCLONE!' : 'XLR8 SLOW-MOTION!',
        `เวลาของศัตรูรอบตัวช้าลงเป็นเวลา ${ability.duration} วินาที`,
        ability.color
      );
      break;
    }

    case 'hack':
    case 'assimilate': {
      // Grey Matter Hack Technology / Upgrade Technological Assimilation
      if (ability.type === 'assimilate') {
        runtime.playerShieldUntil = now + ability.duration * 1000;
        runtime.assimilateUntil = now + ability.duration * 1000;
      }
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.4, runtime.playerPos.z], ability.range, ability.color, 0.75, 1.1);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 34, 9, 0.24);
      triggerCameraShake(0.35);
      applyAreaDamage(runtime.playerPos, ability.range, dmg, ability.color, 5, 2.6);

      // Automatically hack any nearby Alien Tech Terminals!
      let hackedAny = false;
      for (const term of TECH_TERMINALS) {
        const d = Math.hypot(runtime.playerPos.x - term.position[0], runtime.playerPos.z - term.position[2]);
        if (d <= ability.range + 4) {
          store.hackTerminal(term.id);
          hackedAny = true;
        }
      }
      if (ability.isUltimate && form === 'greymatter') {
        store.healPlayer(35);
      }
      if (!hackedAny) {
        store.pushToast(
          `${ability.name}!`,
          ability.type === 'assimilate'
            ? 'ผสานเทคโนโลยีสำเร็จ — เสริมเกราะและสตันศัตรูรอบตัว!'
            : 'แฮ็กระบบศัตรูสำเร็จ — สตันศัตรูในรัศมี!',
          ability.color
        );
      }
      break;
    }

    case 'cloak':
    case 'intangible': {
      runtime.playerCloakUntil = now + ability.duration * 1000;
      if (ability.type === 'intangible') {
        runtime.playerIntangibleUntil = now + ability.duration * 1000;
      }
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.5, runtime.playerPos.z], ability.range, ability.color, 0.45, 0.8);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 26, 7, 0.2);
      applyAreaDamage(runtime.playerPos, ability.range, dmg, ability.color, 5, 0.4);
      store.pushToast(
        ability.type === 'intangible' ? 'GHOSTFREAK INTANGIBILITY!' : `${ability.name}!`,
        ability.type === 'intangible'
          ? `ล่องหนและทะลุผ่านการโจมตีทั้งหมด ${ability.duration} วินาที!`
          : `พรางตัว ${ability.duration} วินาที + ดาเมจ +45%`,
        ability.color
      );
      break;
    }

    case 'possess': {
      // Ghostfreak Possession: drains HP from nearby enemies and heals Ghostfreak
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.5, runtime.playerPos.z], ability.range, ability.color, 0.7, 1.0);
      spawnParticles([origin.x, origin.y, origin.z], ability.color, 34, 9, 0.24);
      triggerCameraShake(0.38);
      const hitCount = applyAreaDamage(runtime.playerPos, ability.range, dmg, ability.color, -6, 3.0);
      if (hitCount > 0) {
        store.healPlayer(Math.min(80, hitCount * 28));
      }
      store.pushToast('SPECTRAL POSSESSION!', 'เข้าสิงและดูดพลังชีวิตศัตรูพร้อมสตัน 3 วินาที!', ability.color);
      break;
    }

    case 'heal': {
      const healAmt = Math.round(store.maxHp * 0.4);
      store.healPlayer(healAmt);
      spawnShockwave([runtime.playerPos.x, runtime.playerPos.y + 0.3, runtime.playerPos.z], 7.5, ability.color, 0.65, 0.8);
      store.pushToast(`${ability.name}!`, `ฟื้นฟู HP +${healAmt}`, ability.color);
      break;
    }

    case 'trap':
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
        isUlt ? 1.6 : 0.9
      );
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
): number {
  const store = useGameStore.getState();
  const now = performance.now();
  let hits = 0;
  runtime.enemies.forEach((er, id) => {
    if (er.state === 'dead') return;
    const dist = er.position.distanceTo(center);
    if (dist <= radius + (er.isBoss ? 2.2 : 1.0)) {
      hits += 1;
      const isCrit = Math.random() < (now < runtime.trackingUntil ? 0.45 : 0.22);
      store.damageEnemy(id, damage, isCrit);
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
  return hits;
}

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
    const slowFactor = now < runtime.slowMoUntil ? runtime.slowMoFactor : 1;

    for (let i = runtime.projectiles.length - 1; i >= 0; i--) {
      const p = runtime.projectiles[i];
      const stepDt = p.owner === 'enemy' ? dt * slowFactor : dt;
      p.life -= stepDt;
      if (p.life <= 0) {
        runtime.projectiles.splice(i, 1);
        continue;
      }

      p.position.addScaledVector(p.velocity, stepDt);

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
            const isCrit = Math.random() < (now < runtime.trackingUntil ? 0.45 : 0.2);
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
        const dx = runtime.playerPos.x - p.position.x;
        const dy = runtime.playerPos.y + 1.1 - p.position.y;
        const dz = runtime.playerPos.z - p.position.z;
        if (dx * dx + dy * dy + dz * dz <= (1.1 + p.radius) ** 2) {
          store.damagePlayer(p.damage);
          runtime.projectiles.splice(i, 1);
        }
      }
    }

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
      const isBeam = p.piercing;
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
          <meshBasicMaterial color="#39ff14" toneMapped={false} />
        </mesh>
      ))}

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
