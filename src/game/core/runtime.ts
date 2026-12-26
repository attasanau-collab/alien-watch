import * as THREE from 'three';

export interface ActiveProjectile {
  id: number;
  owner: 'player' | 'enemy';
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  color: string;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  effectType:
    | 'fire'
    | 'crystal'
    | 'speed'
    | 'tech'
    | 'slime'
    | 'ghost'
    | 'aquatic'
    | 'enemy';
  piercing?: boolean;
  aoeRadius?: number;
  stunDuration?: number;
  hitIds: Set<string>;
}

export interface ActiveWave {
  id: number;
  position: THREE.Vector3;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  height?: number;
}

export interface ParticleBurstRequest {
  position: [number, number, number];
  color: string;
  count: number;
  speed: number;
  size?: number;
}

export interface EnemyRuntime {
  id: string;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotationY: number;
  stunUntil: number;
  hitFlashUntil: number;
  attackCooldown: number;
  state: 'patrol' | 'chase' | 'attack' | 'retreat' | 'stunned' | 'dead';
  patrolTarget: THREE.Vector3;
  animTime: number;
  isBoss: boolean;
}

/**
 * High-frequency mutable runtime state read inside Three.js useFrame loops
 * without triggering React re-renders.
 */
export const runtime = {
  playerPos: new THREE.Vector3(0, 1, 14),
  playerVel: new THREE.Vector3(0, 0, 0),
  playerYaw: Math.PI,
  playerSpeed: 0,
  playerGrounded: true,
  playerFlying: false,
  playerInWater: false,
  playerAction: 'idle' as
    | 'idle'
    | 'walk'
    | 'run'
    | 'sprint'
    | 'jump'
    | 'fall'
    | 'dodge'
    | 'attack'
    | 'skill'
    | 'fly'
    | 'swim'
    | 'transform',
  playerActionUntil: 0,
  playerCombo: 0,
  playerComboResetAt: 0,
  playerShieldUntil: 0,
  playerCloakUntil: 0,
  playerIntangibleUntil: 0,
  playerInvulnUntil: 0,
  playerHitFlashUntil: 0,

  // Classic Alien Special Status Timers
  slowMoUntil: 0,
  slowMoFactor: 0.28, // Enemy/projectile time scale during XLR8 Hyper-Speed
  trackingUntil: 0, // Wildmutt sensory tracking highlight
  assimilateUntil: 0, // Upgrade tech assimilation buff

  // Camera
  cameraYaw: Math.PI,
  cameraPitch: 0.34,
  cameraDistance: 7.5,
  cameraShake: 0,
  cameraShakeDecay: 3.5,

  // Lock-on target
  lockedEnemyId: null as string | null,

  // Transformation FX state
  transformActive: false,
  transformProgress: 0,
  transformColor: '#39ff14',
  transformTargetName: '',

  // Combat entities
  enemies: new Map<string, EnemyRuntime>(),
  projectiles: [] as ActiveProjectile[],
  waves: [] as ActiveWave[],
  particleQueue: [] as ParticleBurstRequest[],

  // Teleport request (ONLY used on New Game / Continue / Respawn — NEVER on Transform!)
  pendingTeleport: null as [number, number, number] | null,

  // Global counters
  nextProjectileId: 1,
  nextWaveId: 1,
};

export function triggerCameraShake(intensity: number) {
  runtime.cameraShake = Math.min(1.5, Math.max(runtime.cameraShake, intensity));
}

export function spawnParticles(
  position: [number, number, number],
  color: string,
  count = 18,
  speed = 6,
  size = 0.22
) {
  if (runtime.particleQueue.length < 48) {
    runtime.particleQueue.push({ position, color, count, speed, size });
  }
}

export function spawnShockwave(
  position: [number, number, number],
  maxRadius: number,
  color: string,
  duration = 0.55,
  height = 0.35
) {
  runtime.waves.push({
    id: runtime.nextWaveId++,
    position: new THREE.Vector3(position[0], position[1], position[2]),
    radius: 0.5,
    maxRadius,
    color,
    life: duration,
    maxLife: duration,
    height,
  });
}

export function isInWaterBasin(x: number, z: number): boolean {
  // Scenic Aquatic Lagoon between Nova City & Crystal Forest for Ripjaws swimming
  return Math.hypot(x - -36, z - -14) < 16.5;
}
