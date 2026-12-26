export type FormId =
  | 'human'
  | 'ignitor'
  | 'aquabite'
  | 'titan_rock'
  | 'flasher'
  | 'psychon'
  | 'sky_fang'
  | 'voltex'
  | 'nightmare'
  | 'thorn'
  | 'cosmor';

export type AlienId = Exclude<FormId, 'human'>;

export type ElementType =
  | 'HUMAN'
  | 'FIRE'
  | 'WATER'
  | 'EARTH'
  | 'SPEED'
  | 'PSYCHIC'
  | 'AIR'
  | 'ELECTRIC'
  | 'SHADOW'
  | 'NATURE'
  | 'COSMIC';

export type ZoneId =
  | 'nova_city'
  | 'crystal_forest'
  | 'volcanic_wasteland'
  | 'frozen_peak'
  | 'alien_ruins';

export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH';

export type GamePhase = 'menu' | 'playing' | 'watch' | 'paused' | 'dialogue' | 'gameover' | 'victory';

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  key: 'F' | 'R' | '1' | '2' | '3' | '4';
  damage: number;
  energyCost: number;
  cooldown: number;
  range: number;
  type: 'melee' | 'projectile' | 'aoe' | 'dash' | 'shield' | 'heal' | 'beam' | 'trap' | 'cloak' | 'flight';
  color: string;
  isUltimate?: boolean;
}

export interface AlienStats {
  maxHealth: number;
  speed: number;
  sprintMultiplier: number;
  jumpForce: number;
  attackPower: number;
  defense: number;
  canDoubleJump?: boolean;
  canFly?: boolean;
  scale: number;
}

export interface AlienDef {
  id: FormId;
  code: string;
  name: string;
  title: string;
  element: ElementType;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  description: string;
  combatStyle: string;
  stats: AlienStats;
  abilities: [AbilityDef, AbilityDef, AbilityDef];
  ultimate: AbilityDef;
}

export type EnemyType =
  | 'scout'
  | 'soldier'
  | 'heavy_brute'
  | 'flying_creature'
  | 'ranged_attacker'
  | 'elite_guardian';

export type BossId = 'magma_overlord' | 'frost_leviathan' | 'void_sovereign';

export interface EnemyState {
  id: string;
  type: EnemyType;
  name: string;
  zone: ZoneId;
  spawnPos: [number, number, number];
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  xpReward: number;
  alive: boolean;
  respawnAt: number;
  isBoss?: boolean;
  bossId?: BossId;
  phase?: number;
}

export type MissionCategory = 'main' | 'side' | 'exploration' | 'boss' | 'collectible';

export interface MissionObjective {
  id: string;
  description: string;
  type: 'talk' | 'kill' | 'kill_zone' | 'visit' | 'collect' | 'transform' | 'boss';
  targetId?: string;
  targetCount: number;
  currentCount: number;
}

export interface MissionDef {
  id: string;
  chapter?: number;
  chapterTitle?: string;
  title: string;
  description: string;
  category: MissionCategory;
  zone: ZoneId;
  waypoint: [number, number, number];
  objectives: MissionObjective[];
  xpReward: number;
  coreReward: number;
  prerequisiteId?: string;
  status: 'locked' | 'active' | 'completed';
}

export interface NPCDef {
  id: string;
  name: string;
  role: string;
  zone: ZoneId;
  position: [number, number, number];
  color: string;
  dialogues: {
    default: string[];
    missionId?: string;
    missionText?: string[];
  };
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  type: 'consumable' | 'material' | 'artifact';
  color: string;
}

export interface AlienMastery {
  level: number;
  xp: number;
  skillRank: number;
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  showControlsHint: boolean;
  invertY: boolean;
}

export interface SaveData {
  version: number;
  timestamp: number;
  playerPosition: [number, number, number];
  currentForm: FormId;
  unlockedAliens: AlienId[];
  watchUnlocked: boolean;
  watchLevel: number;
  playerLevel: number;
  experience: number;
  hp: number;
  maxHp: number;
  watchEnergy: number;
  maxWatchEnergy: number;
  alienCores: number;
  mastery: Record<AlienId, AlienMastery>;
  missions: Record<string, { status: MissionDef['status']; counts: number[] }>;
  visitedZones: ZoneId[];
  collectedCoreIds: string[];
  defeatedBossIds: BossId[];
  inventory: InventoryItem[];
  settings: GameSettings;
}

export interface FloatingDamage {
  id: number;
  amount: number;
  position: [number, number, number];
  color: string;
  isCrit?: boolean;
  createdAt: number;
}

export interface ToastNotification {
  id: number;
  title: string;
  subtitle?: string;
  color?: string;
  createdAt: number;
}
