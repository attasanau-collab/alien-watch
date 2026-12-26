import { BossId, EnemyState, EnemyType, ZoneId } from '../core/types';
import { getTerrainHeight } from '../core/worldHeight';

function onGround(x: number, z: number, yOff = 0): [number, number, number] {
  return [x, getTerrainHeight(x, z) + yOff, z];
}

export interface BossMeta {
  id: BossId;
  name: string;
  title: string;
  zone: ZoneId;
  color: string;
  glowColor: string;
  maxHp: number;
  damage: number;
  speed: number;
  xpReward: number;
  coreReward: number;
  spawnPos: [number, number, number];
}

export const BOSS_META: Record<BossId, BossMeta> = {
  magma_overlord: {
    id: 'magma_overlord',
    name: 'MAGMA OVERLORD',
    title: 'Tyrant of the Volcanic Core',
    zone: 'volcanic_wasteland',
    color: '#ff3b00',
    glowColor: '#ffb703',
    maxHp: 680,
    damage: 24,
    speed: 4.8,
    xpReward: 420,
    coreReward: 5,
    spawnPos: onGround(86, -54),
  },
  frost_leviathan: {
    id: 'frost_leviathan',
    name: 'FROST LEVIATHAN',
    title: 'Glacial Apex Sovereign',
    zone: 'frozen_peak',
    color: '#38bdf8',
    glowColor: '#e0f2fe',
    maxHp: 820,
    damage: 27,
    speed: 5.5,
    xpReward: 540,
    coreReward: 6,
    spawnPos: onGround(-82, 74),
  },
  void_sovereign: {
    id: 'void_sovereign',
    name: 'VOID SOVEREIGN',
    title: 'Harbinger of the Shattered Watch',
    zone: 'alien_ruins',
    color: '#a855f7',
    glowColor: '#f0abfc',
    maxHp: 1150,
    damage: 32,
    speed: 6.2,
    xpReward: 900,
    coreReward: 10,
    spawnPos: onGround(82, 76),
  },
};

function makeEnemy(
  id: string,
  type: EnemyType,
  zone: ZoneId,
  x: number,
  z: number
): EnemyState {
  const configs: Record<
    EnemyType,
    { name: string; hp: number; damage: number; speed: number; xp: number; yOff?: number }
  > = {
    scout: { name: 'Alien Scout', hp: 85, damage: 10, speed: 6.8, xp: 35 },
    soldier: { name: 'Alien Soldier', hp: 130, damage: 14, speed: 5.4, xp: 50 },
    heavy_brute: { name: 'Heavy Brute', hp: 230, damage: 22, speed: 4.1, xp: 85 },
    flying_creature: { name: 'Void Wing', hp: 105, damage: 13, speed: 7.4, xp: 55, yOff: 3.2 },
    ranged_attacker: { name: 'Plasma Striker', hp: 110, damage: 15, speed: 4.9, xp: 60 },
    elite_guardian: { name: 'Elite Guardian', hp: 310, damage: 24, speed: 5.2, xp: 120 },
  };
  const cfg = configs[type];
  return {
    id,
    type,
    name: cfg.name,
    zone,
    spawnPos: onGround(x, z, cfg.yOff ?? 0),
    hp: cfg.hp,
    maxHp: cfg.hp,
    damage: cfg.damage,
    speed: cfg.speed,
    xpReward: cfg.xp,
    alive: true,
    respawnAt: 0,
  };
}

export function createInitialEnemies(): EnemyState[] {
  const list: EnemyState[] = [
    // Nova City outskirts scouts (easy starter combat)
    makeEnemy('e_city_1', 'scout', 'nova_city', -28, -24),
    makeEnemy('e_city_2', 'scout', 'nova_city', 30, -22),
    makeEnemy('e_city_3', 'soldier', 'nova_city', -24, 30),

    // Crystal Forest
    makeEnemy('e_forest_1', 'scout', 'crystal_forest', -66, -44),
    makeEnemy('e_forest_2', 'soldier', 'crystal_forest', -78, -64),
    makeEnemy('e_forest_3', 'flying_creature', 'crystal_forest', -92, -48),
    makeEnemy('e_forest_4', 'ranged_attacker', 'crystal_forest', -84, -36),
    makeEnemy('e_forest_5', 'heavy_brute', 'crystal_forest', -98, -62),

    // Volcanic Wasteland
    makeEnemy('e_volc_1', 'soldier', 'volcanic_wasteland', 66, -40),
    makeEnemy('e_volc_2', 'heavy_brute', 'volcanic_wasteland', 74, -66),
    makeEnemy('e_volc_3', 'ranged_attacker', 'volcanic_wasteland', 98, -42),
    makeEnemy('e_volc_4', 'flying_creature', 'volcanic_wasteland', 102, -62),

    // Frozen Peak
    makeEnemy('e_frozen_1', 'scout', 'frozen_peak', -62, 58),
    makeEnemy('e_frozen_2', 'soldier', 'frozen_peak', -74, 88),
    makeEnemy('e_frozen_3', 'ranged_attacker', 'frozen_peak', -98, 66),
    makeEnemy('e_frozen_4', 'elite_guardian', 'frozen_peak', -92, 84),

    // Alien Ruins
    makeEnemy('e_ruins_1', 'soldier', 'alien_ruins', 62, 68),
    makeEnemy('e_ruins_2', 'ranged_attacker', 'alien_ruins', 70, 92),
    makeEnemy('e_ruins_3', 'flying_creature', 'alien_ruins', 96, 62),
    makeEnemy('e_ruins_4', 'elite_guardian', 'alien_ruins', 94, 88),
  ];

  // Add the 3 Bosses
  (Object.values(BOSS_META) as BossMeta[]).forEach((b) => {
    list.push({
      id: `boss_${b.id}`,
      type: 'elite_guardian',
      name: b.name,
      zone: b.zone,
      spawnPos: b.spawnPos,
      hp: b.maxHp,
      maxHp: b.maxHp,
      damage: b.damage,
      speed: b.speed,
      xpReward: b.xpReward,
      alive: true,
      respawnAt: 0,
      isBoss: true,
      bossId: b.id,
      phase: 1,
    });
  });

  return list;
}
