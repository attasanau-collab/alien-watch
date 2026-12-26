export type FormId =
  | 'human'
  | 'heatblast'
  | 'wildmutt'
  | 'diamondhead'
  | 'xlr8'
  | 'greymatter'
  | 'fourarms'
  | 'stinkfly'
  | 'ripjaws'
  | 'upgrade'
  | 'ghostfreak';

export type AlienId = Exclude<FormId, 'human'>;

export type ElementType =
  | 'HUMAN'
  | 'FIRE'
  | 'SENSORY'
  | 'CRYSTAL'
  | 'SPEED'
  | 'INTELLECT'
  | 'STRENGTH'
  | 'FLIGHT'
  | 'AQUATIC'
  | 'TECH'
  | 'GHOST';

export type ZoneId =
  | 'nova_city'
  | 'crystal_forest'
  | 'volcanic_wasteland'
  | 'frozen_peak'
  | 'alien_ruins';

export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH';

export type GamePhase =
  | 'menu'
  | 'playing'
  | 'watch'
  | 'paused'
  | 'dialogue'
  | 'gameover'
  | 'victory'
  | 'asset_manager';

export type AnimationStateKey =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'fall'
  | 'attack'
  | 'attack_01'
  | 'attack_02'
  | 'skill'
  | 'fly'
  | 'swim'
  | 'transform';

export type AnimationMapping = Partial<Record<AnimationStateKey, string>>;

export type AssetLoadStatus = 'IDLE' | 'LOADING' | 'LOADED' | 'MISSING' | 'ERROR';

export interface AlienModelConfig {
  modelPath: string;
  gltfFallbackPath: string;
  scale: number;
  positionOffset: [number, number, number];
  rotationOffset: [number, number, number];
  animationMapping: AnimationMapping;
}

export interface AlienModelOverride {
  scale?: number;
  positionOffset?: [number, number, number];
  rotationOffset?: [number, number, number];
  animationMapping?: AnimationMapping;
}

export interface ColliderConfig {
  halfHeight: number;
  radius: number;
  visualYOffset: number;
}

export type AbilityEffectKind =
  | 'melee'
  | 'projectile'
  | 'aoe'
  | 'dash'
  | 'shield'
  | 'heal'
  | 'beam'
  | 'trap'
  | 'cloak'
  | 'flight'
  | 'track'
  | 'slowmo'
  | 'hack'
  | 'slime'
  | 'bite'
  | 'assimilate'
  | 'possess'
  | 'intangible'
  | 'crystal_spike'
  | 'super_jump';

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  slotLabel: 'BASIC' | 'SECONDARY' | 'SPECIAL' | 'ULTIMATE';
  key: 'F' | '1' | '2' | 'R';
  damage: number;
  energyCost: number;
  cooldown: number;
  range: number;
  duration: number;
  type: AbilityEffectKind;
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
  swimSpeedMultiplier?: number;
  canDoubleJump?: boolean;
  canFly?: boolean;
  canSwim?: boolean;
  isSmall?: boolean;
  scale: number;
}

export interface AlienDef {
  id: FormId;
  code: string;
  name: string;
  species: string;
  homeworld: string;
  title: string;
  element: ElementType;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  description: string;
  combatStyle: string;
  modelConfig: AlienModelConfig;
  collider: ColliderConfig;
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
