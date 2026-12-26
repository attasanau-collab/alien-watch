import { create } from 'zustand';
import { ALIEN_IDS, FORMS } from '../game/aliens/alienData';
import { alienModelLoader } from '../game/assets/AlienModelLoader';
import { audioManager } from '../game/audio/AudioManager';
import { SAVE_STORAGE_KEY, ZONES } from '../game/core/constants';
import { runtime, spawnParticles, spawnShockwave, triggerCameraShake } from '../game/core/runtime';
import {
  AlienId,
  AlienMastery,
  BossId,
  EnemyState,
  FloatingDamage,
  FormId,
  GamePhase,
  GameSettings,
  InventoryItem,
  MissionDef,
  SaveData,
  ToastNotification,
  ZoneId,
} from '../game/core/types';
import { BOSS_META, createInitialEnemies } from '../game/enemies/enemyData';
import { createInitialMissions } from '../game/missions/missionData';

const SAVE_VERSION = 2;

function createInitialMastery(): Record<AlienId, AlienMastery> {
  const m = {} as Record<AlienId, AlienMastery>;
  for (const id of ALIEN_IDS) {
    m[id] = { level: 1, xp: 0, skillRank: 1 };
  }
  return m;
}

function createInitialInventory(): InventoryItem[] {
  return [
    {
      id: 'med_cell',
      name: 'Plumber Med-Kit',
      description: 'ฟื้นฟู HP 60% ทันที',
      quantity: 3,
      type: 'consumable',
      color: '#22c55e',
    },
    {
      id: 'energy_battery',
      name: 'Omnitrix Power Cell',
      description: 'เติมพลังงาน Omnitrix เต็ม 100%',
      quantity: 2,
      type: 'consumable',
      color: '#39ff14',
    },
    {
      id: 'alien_relic',
      name: 'Galvan Data Core',
      description: 'ข้อมูลต้นกำเนิดของ Omnitrix จาก Galvan Prime',
      quantity: 1,
      type: 'artifact',
      color: '#a855f7',
    },
  ];
}

function defaultSettings(): GameSettings {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 860;
  return {
    graphicsQuality: isMobile ? 'LOW' : 'MEDIUM',
    cameraSensitivity: 1.0,
    masterVolume: 0.72,
    musicVolume: 0.38,
    sfxVolume: 0.85,
    muted: false,
    showControlsHint: true,
    invertY: false,
  };
}

function readSaveFromStorage(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== SAVE_VERSION ||
      !Array.isArray(parsed.playerPosition) ||
      parsed.playerPosition.length !== 3
    ) {
      return null;
    }
    return parsed as SaveData;
  } catch {
    return null;
  }
}

export interface ActiveDialogue {
  npcId: string;
  npcName: string;
  npcRole: string;
  lines: string[];
  index: number;
}

export interface NearbyInteractable {
  type: 'npc' | 'core' | 'terminal';
  id: string;
  label: string;
}

interface GameStoreState {
  phase: GamePhase;
  previousPhaseBeforeAssetMgr: GamePhase;
  hasSave: boolean;
  currentZone: ZoneId;
  zoneBanner: { name: string; thaiName: string; subtitle: string; color: string; until: number } | null;

  // Player & Classic Omnitrix
  currentForm: FormId;
  unlockedAliens: AlienId[];
  watchLevel: number;
  selectedWatchIndex: number;
  hp: number;
  maxHp: number;
  watchEnergy: number;
  maxWatchEnergy: number;
  formTimeLeft: number;
  maxFormTime: number;
  watchCooldownUntil: number;
  transformBanner: { name: string; title: string; element: string; color: string; until: number } | null;

  // Cooldowns (timestamp ms when ready)
  cooldowns: Record<string, number>;

  // Progression
  playerLevel: number;
  experience: number;
  alienCores: number;
  mastery: Record<AlienId, AlienMastery>;
  inventory: InventoryItem[];

  // World entities
  enemies: EnemyState[];
  activeBossId: BossId | null;
  bossIntroBanner: { name: string; title: string; color: string; until: number } | null;
  defeatedBossIds: BossId[];
  visitedZones: ZoneId[];
  collectedCoreIds: string[];
  hackedTerminalIds: string[];
  missions: MissionDef[];
  activeDialogue: ActiveDialogue | null;
  nearbyInteract: NearbyInteractable | null;

  // Feedback
  floatingDamages: FloatingDamage[];
  toasts: ToastNotification[];
  comboCount: number;
  lockedTargetName: string | null;
  lockedTargetHpPct: number;

  // Settings
  settings: GameSettings;

  // Actions
  startNewGame: () => void;
  continueGame: () => void;
  setPhase: (phase: GamePhase) => void;
  openAssetManager: () => void;
  closeAssetManager: () => void;
  openWatchWheel: () => void;
  closeWatchWheel: () => void;
  selectWatchIndex: (idx: number) => void;
  rotateWatchIndex: (delta: number) => void;
  transformTo: (form: FormId) => void;
  revertToHuman: (notify?: boolean) => void;

  // Tick & stats
  tickGame: (dt: number) => void;
  damagePlayer: (amount: number) => void;
  healPlayer: (amount: number) => void;
  consumeEnergy: (amount: number) => boolean;
  setCooldown: (abilityId: string, seconds: number) => void;
  isAbilityReady: (abilityId: string) => boolean;
  setCombo: (count: number) => void;
  setLockedTarget: (name: string | null, hpPct?: number) => void;

  // Combat on enemies
  damageEnemy: (enemyId: string, amount: number, isCrit?: boolean) => void;
  setActiveBoss: (bossId: BossId | null) => void;

  // World & missions
  enterZone: (zone: ZoneId) => void;
  collectCore: (coreId: string) => void;
  hackTerminal: (terminalId: string) => void;
  talkToNPC: (npcId: string, npcName: string, npcRole: string, lines: string[]) => void;
  advanceDialogue: () => void;
  setNearbyInteract: (item: NearbyInteractable | null) => void;
  progressMission: (
    type: 'talk' | 'kill' | 'kill_zone' | 'visit' | 'collect' | 'transform' | 'boss',
    targetId?: string,
    amount?: number
  ) => void;

  // Progression & Inventory
  addExperience: (xp: number, alienForm?: FormId) => void;
  upgradeAlienSkill: (alienId: AlienId) => void;
  upgradeWatch: () => void;
  useInventoryItem: (itemId: string) => void;

  // Feedback
  pushDamageNumber: (amount: number, pos: [number, number, number], color: string, isCrit?: boolean) => void;
  pushToast: (title: string, subtitle?: string, color?: string) => void;

  // Save & Settings
  updateSettings: (partial: Partial<GameSettings>) => void;
  saveGame: (silent?: boolean) => void;
  resetSave: () => void;
  respawnPlayer: () => void;
}

let nextToastId = 1;
let nextDmgId = 1;

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: 'menu',
  previousPhaseBeforeAssetMgr: 'menu',
  hasSave: Boolean(readSaveFromStorage()),
  currentZone: 'nova_city',
  zoneBanner: null,

  currentForm: 'human',
  unlockedAliens: [...ALIEN_IDS],
  watchLevel: 1,
  selectedWatchIndex: 0,
  hp: FORMS.human.stats.maxHealth,
  maxHp: FORMS.human.stats.maxHealth,
  watchEnergy: 100,
  maxWatchEnergy: 100,
  formTimeLeft: 0,
  maxFormTime: 90,
  watchCooldownUntil: 0,
  transformBanner: null,

  cooldowns: {},

  playerLevel: 1,
  experience: 0,
  alienCores: 3,
  mastery: createInitialMastery(),
  inventory: createInitialInventory(),

  enemies: createInitialEnemies(),
  activeBossId: null,
  bossIntroBanner: null,
  defeatedBossIds: [],
  visitedZones: ['nova_city'],
  collectedCoreIds: [],
  hackedTerminalIds: [],
  missions: createInitialMissions(),
  activeDialogue: null,
  nearbyInteract: null,

  floatingDamages: [],
  toasts: [],
  comboCount: 0,
  lockedTargetName: null,
  lockedTargetHpPct: 0,

  settings: defaultSettings(),

  startNewGame: () => {
    const settings = get().settings;
    audioManager.setSettings(settings.masterVolume, settings.musicVolume, settings.sfxVolume, settings.muted);
    audioManager.startAmbientMusic();
    alienModelLoader.validateAllAssets(false).catch(() => {});

    runtime.pendingTeleport = [0, 1.5, 14];
    runtime.playerPos.set(0, 1.5, 14);
    runtime.cameraYaw = Math.PI;
    runtime.projectiles = [];
    runtime.waves = [];
    runtime.lockedEnemyId = null;
    runtime.slowMoUntil = 0;
    runtime.trackingUntil = 0;
    runtime.playerIntangibleUntil = 0;

    set({
      phase: 'playing',
      currentZone: 'nova_city',
      zoneBanner: {
        name: ZONES.nova_city.name,
        thaiName: ZONES.nova_city.thaiName,
        subtitle: ZONES.nova_city.subtitle,
        color: ZONES.nova_city.color,
        until: Date.now() + 4000,
      },
      currentForm: 'human',
      unlockedAliens: [...ALIEN_IDS],
      watchLevel: 1,
      selectedWatchIndex: 0,
      hp: FORMS.human.stats.maxHealth,
      maxHp: FORMS.human.stats.maxHealth,
      watchEnergy: 100,
      maxWatchEnergy: 100,
      formTimeLeft: 0,
      maxFormTime: 90,
      watchCooldownUntil: 0,
      cooldowns: {},
      playerLevel: 1,
      experience: 0,
      alienCores: 3,
      mastery: createInitialMastery(),
      inventory: createInitialInventory(),
      enemies: createInitialEnemies(),
      activeBossId: null,
      bossIntroBanner: null,
      defeatedBossIds: [],
      visitedZones: ['nova_city'],
      collectedCoreIds: [],
      hackedTerminalIds: [],
      missions: createInitialMissions(),
      activeDialogue: null,
      floatingDamages: [],
      toasts: [],
      comboCount: 0,
    });
    get().pushToast(
      'IT’S HERO TIME!',
      'กด [Q] เพื่อเปิด Classic Omnitrix หรือ [M] เปิด Asset Manager',
      '#39ff14'
    );
    get().saveGame(true);
  },

  continueGame: () => {
    const data = readSaveFromStorage();
    if (!data) {
      get().startNewGame();
      return;
    }
    const mergedSettings = { ...defaultSettings(), ...(data.settings || {}) };
    audioManager.setSettings(
      mergedSettings.masterVolume,
      mergedSettings.musicVolume,
      mergedSettings.sfxVolume,
      mergedSettings.muted
    );
    audioManager.startAmbientMusic();
    alienModelLoader.validateAllAssets(false).catch(() => {});

    const baseMissions = createInitialMissions();
    const restoredMissions = baseMissions.map((m) => {
      const saved = data.missions?.[m.id];
      if (!saved) return m;
      return {
        ...m,
        status: saved.status,
        objectives: m.objectives.map((o, idx) => ({
          ...o,
          currentCount: saved.counts?.[idx] ?? o.currentCount,
        })),
      };
    });

    const restoredEnemies = createInitialEnemies().map((e) => {
      if (e.isBoss && e.bossId && data.defeatedBossIds?.includes(e.bossId)) {
        return { ...e, alive: false, hp: 0 };
      }
      return e;
    });

    const form: FormId = FORMS[data.currentForm] ? data.currentForm : 'human';
    const px = Number.isFinite(data.playerPosition[0]) ? data.playerPosition[0] : 0;
    const py = Number.isFinite(data.playerPosition[1]) ? Math.max(0.5, data.playerPosition[1]) : 1.5;
    const pz = Number.isFinite(data.playerPosition[2]) ? data.playerPosition[2] : 14;
    runtime.pendingTeleport = [px, py, pz];
    runtime.playerPos.set(px, py, pz);
    runtime.projectiles = [];
    runtime.waves = [];

    set({
      phase: 'playing',
      currentForm: form,
      unlockedAliens: [...ALIEN_IDS],
      watchLevel: data.watchLevel || 1,
      playerLevel: data.playerLevel || 1,
      experience: data.experience || 0,
      hp: Math.max(20, data.hp || FORMS[form].stats.maxHealth),
      maxHp: data.maxHp || FORMS[form].stats.maxHealth,
      watchEnergy: data.watchEnergy ?? 100,
      maxWatchEnergy: data.maxWatchEnergy ?? 100,
      formTimeLeft: form === 'human' ? 0 : 90 + ((data.watchLevel || 1) - 1) * 20,
      maxFormTime: 90 + ((data.watchLevel || 1) - 1) * 20,
      alienCores: data.alienCores ?? 3,
      mastery: { ...createInitialMastery(), ...(data.mastery || {}) },
      missions: restoredMissions,
      visitedZones:
        Array.isArray(data.visitedZones) && data.visitedZones.length ? data.visitedZones : ['nova_city'],
      collectedCoreIds: Array.isArray(data.collectedCoreIds) ? data.collectedCoreIds : [],
      defeatedBossIds: Array.isArray(data.defeatedBossIds) ? data.defeatedBossIds : [],
      enemies: restoredEnemies,
      inventory:
        Array.isArray(data.inventory) && data.inventory.length ? data.inventory : createInitialInventory(),
      settings: mergedSettings,
      activeDialogue: null,
    });
    get().pushToast('โหลดเกมสำเร็จ', 'ยินดีต้อนรับกลับสู่ Ben 10 Classic Omnitrix!', '#39ff14');
  },

  setPhase: (phase) => set({ phase }),

  openAssetManager: () => {
    const cur = get().phase;
    if (cur === 'asset_manager') return;
    if (document.pointerLockElement) document.exitPointerLock();
    set({ previousPhaseBeforeAssetMgr: cur, phase: 'asset_manager' });
    alienModelLoader.validateAllAssets(false).catch(() => {});
  },

  closeAssetManager: () => {
    const prev = get().previousPhaseBeforeAssetMgr;
    set({ phase: prev === 'asset_manager' ? 'menu' : prev });
  },

  openWatchWheel: () => {
    const state = get();
    if (state.phase !== 'playing') return;
    if (Date.now() < state.watchCooldownUntil) {
      const rem = ((state.watchCooldownUntil - Date.now()) / 1000).toFixed(1);
      state.pushToast('Omnitrix กำลังชาร์จ', `รออีก ${rem} วินาที`, '#f59e0b');
      return;
    }
    audioManager.playWatchOpen();
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    set({ phase: 'watch' });
  },

  closeWatchWheel: () => {
    if (get().phase === 'watch') {
      set({ phase: 'playing' });
    }
  },

  selectWatchIndex: (idx) => {
    const len = ALIEN_IDS.length;
    const normalized = ((idx % len) + len) % len;
    if (normalized !== get().selectedWatchIndex) {
      audioManager.playWatchDial();
      set({ selectedWatchIndex: normalized });
    }
  },

  rotateWatchIndex: (delta) => {
    get().selectWatchIndex(get().selectedWatchIndex + delta);
  },

  transformTo: (targetForm) => {
    const state = get();
    const now = Date.now();
    if (targetForm === state.currentForm) {
      set({ phase: 'playing' });
      return;
    }
    if (targetForm !== 'human' && state.watchEnergy < 12) {
      state.pushToast('พลังงาน Omnitrix ไม่พอ', 'รอพลังงานฟื้นฟูหรือใช้ Power Cell', '#ef4444');
      set({ phase: 'playing' });
      return;
    }

    const def = FORMS[targetForm];
    const lvlBonus = (state.playerLevel - 1) * 14;
    const masteryBonus =
      targetForm !== 'human' ? (state.mastery[targetForm]?.level - 1) * 12 : 0;
    const newMaxHp = def.stats.maxHealth + lvlBonus + masteryBonus;
    const hpRatio = Math.max(0.25, state.hp / Math.max(1, state.maxHp));
    const newHp = Math.min(newMaxHp, Math.max(Math.round(newMaxHp * hpRatio), Math.round(newMaxHp * 0.55)));
    const maxTime = 90 + (state.watchLevel - 1) * 20;

    // Trigger dynamic model load (cached if already loaded; never resets player position!)
    if (targetForm !== 'human') {
      alienModelLoader.loadAlienModel(targetForm).then(() => {
        const diag = alienModelLoader.getDiagnostics(targetForm);
        if (diag.status === 'MISSING') {
          get().pushToast(
            `MISSING ASSET: ${def.name}`,
            `วางไฟล์ที่ public${def.modelConfig.modelPath} แล้วกด [M] เพื่อตรวจสอบ`,
            '#f59e0b'
          );
        }
      });
    }

    // Trigger Iconic Classic Omnitrix Green Flash Transformation FX (preserves world position & camera!)
    runtime.transformActive = true;
    runtime.transformProgress = 0;
    runtime.transformColor = '#39ff14';
    runtime.transformTargetName = def.name;
    runtime.playerAction = 'transform';
    runtime.playerActionUntil = performance.now() + 950;
    runtime.playerInvulnUntil = performance.now() + 1100;

    triggerCameraShake(0.65);
    spawnParticles(
      [runtime.playerPos.x, runtime.playerPos.y + 1.1, runtime.playerPos.z],
      '#39ff14',
      48,
      10,
      0.26
    );
    spawnShockwave(
      [runtime.playerPos.x, runtime.playerPos.y + 0.3, runtime.playerPos.z],
      9.5,
      '#39ff14',
      0.7,
      0.6
    );

    if (targetForm === 'human') {
      audioManager.playRevert();
    } else {
      audioManager.playTransform();
    }

    set({
      phase: 'playing',
      currentForm: targetForm,
      hp: newHp,
      maxHp: newMaxHp,
      watchEnergy: targetForm === 'human' ? state.watchEnergy : Math.max(0, state.watchEnergy - 12),
      formTimeLeft: targetForm === 'human' ? 0 : maxTime,
      maxFormTime: maxTime,
      watchCooldownUntil: now + 2000,
      transformBanner: {
        name: def.name.toUpperCase(),
        title: `${def.species} • ${def.title}`,
        element: def.element,
        color: def.glowColor,
        until: now + 2600,
      },
    });

    if (targetForm !== 'human') {
      get().progressMission('transform', targetForm, 1);
    }
    get().saveGame(true);
  },

  revertToHuman: (notify = true) => {
    const state = get();
    if (state.currentForm === 'human') return;
    audioManager.playRevert();
    const def = FORMS.human;
    const newMaxHp = def.stats.maxHealth + (state.playerLevel - 1) * 14;
    const hpRatio = state.hp / Math.max(1, state.maxHp);
    spawnParticles(
      [runtime.playerPos.x, runtime.playerPos.y + 1, runtime.playerPos.z],
      '#ef4444',
      28,
      7,
      0.2
    );
    set({
      currentForm: 'human',
      maxHp: newMaxHp,
      hp: Math.max(25, Math.round(newMaxHp * hpRatio)),
      formTimeLeft: 0,
      watchCooldownUntil: Date.now() + 2000,
    });
    if (notify) {
      state.pushToast('OMNITRIX TIMEOUT!', 'คืนร่างเป็น Ben Tennyson — Omnitrix กำลังชาร์จใหม่...', '#ef4444');
    }
  },

  tickGame: (dt) => {
    const state = get();
    if (state.phase !== 'playing') return;
    const now = Date.now();

    if (runtime.transformActive) {
      runtime.transformProgress += dt * 1.15;
      if (runtime.transformProgress >= 1) {
        runtime.transformActive = false;
        runtime.transformProgress = 0;
      }
    }

    let nextEnergy = state.watchEnergy;
    let nextTimeLeft = state.formTimeLeft;
    let nextHp = state.hp;
    const energyRegen = (state.currentForm === 'human' ? 11.5 : 4.8) + (state.watchLevel - 1) * 1.6;
    nextEnergy = Math.min(state.maxWatchEnergy, nextEnergy + energyRegen * dt);

    // Ripjaws Aquatic Adaptation passive regen in water!
    const regenRate =
      state.currentForm === 'ripjaws' && runtime.playerInWater
        ? 9.5
        : state.currentForm === 'diamondhead'
        ? 1.5
        : 0.8;

    if (state.hp > 0 && state.hp < state.maxHp) {
      nextHp = Math.min(state.maxHp, state.hp + regenRate * dt);
    }

    if (state.currentForm !== 'human') {
      nextTimeLeft -= dt;
      if (nextTimeLeft <= 0) {
        state.revertToHuman(true);
        return;
      }
    }

    let enemiesChanged = false;
    const updatedEnemies = state.enemies.map((e) => {
      if (!e.alive && !e.isBoss && e.respawnAt > 0 && now >= e.respawnAt) {
        enemiesChanged = true;
        return { ...e, alive: true, hp: e.maxHp, respawnAt: 0 };
      }
      return e;
    });

    const zoneBanner = state.zoneBanner && now < state.zoneBanner.until ? state.zoneBanner : null;
    const transformBanner =
      state.transformBanner && now < state.transformBanner.until ? state.transformBanner : null;
    const bossIntroBanner =
      state.bossIntroBanner && now < state.bossIntroBanner.until ? state.bossIntroBanner : null;

    const toasts = state.toasts.filter((t) => now - t.createdAt < 4500);
    const floatingDamages = state.floatingDamages.filter((f) => now - f.createdAt < 950);

    const needsUpdate =
      Math.abs(nextEnergy - state.watchEnergy) > 0.25 ||
      Math.abs(nextTimeLeft - state.formTimeLeft) > 0.15 ||
      Math.abs(nextHp - state.hp) > 0.3 ||
      enemiesChanged ||
      zoneBanner !== state.zoneBanner ||
      transformBanner !== state.transformBanner ||
      bossIntroBanner !== state.bossIntroBanner ||
      toasts.length !== state.toasts.length ||
      floatingDamages.length !== state.floatingDamages.length;

    if (needsUpdate) {
      set({
        watchEnergy: nextEnergy,
        formTimeLeft: nextTimeLeft,
        hp: nextHp,
        enemies: enemiesChanged ? updatedEnemies : state.enemies,
        zoneBanner,
        transformBanner,
        bossIntroBanner,
        toasts,
        floatingDamages,
      });
    }
  },

  damagePlayer: (rawAmount) => {
    const state = get();
    if (state.phase !== 'playing') return;
    const nowPerf = performance.now();
    // Ghostfreak Intangibility completely phases through all damage!
    if (nowPerf < runtime.playerInvulnUntil || nowPerf < runtime.playerIntangibleUntil) return;

    const formDef = FORMS[state.currentForm];
    const shieldMult = nowPerf < runtime.playerShieldUntil ? 0.3 : 1;
    const defenseReduction = Math.min(0.58, formDef.stats.defense / 100);
    const finalDmg = Math.max(2, Math.round(rawAmount * (1 - defenseReduction) * shieldMult));

    runtime.playerHitFlashUntil = nowPerf + 220;
    runtime.playerInvulnUntil = nowPerf + 380;
    triggerCameraShake(0.32);
    audioManager.playPlayerHurt();
    spawnParticles(
      [runtime.playerPos.x, runtime.playerPos.y + 1.1, runtime.playerPos.z],
      '#ef4444',
      14,
      5,
      0.18
    );

    const nextHp = Math.max(0, state.hp - finalDmg);
    set({ hp: nextHp });

    if (nextHp <= 0) {
      if (document.pointerLockElement) document.exitPointerLock();
      set({ phase: 'gameover' });
    }
  },

  healPlayer: (amount) => {
    const state = get();
    const nextHp = Math.min(state.maxHp, state.hp + amount);
    spawnParticles(
      [runtime.playerPos.x, runtime.playerPos.y + 1.1, runtime.playerPos.z],
      '#4ade80',
      22,
      5,
      0.2
    );
    set({ hp: nextHp });
  },

  consumeEnergy: (amount) => {
    const state = get();
    if (state.watchEnergy < amount) {
      state.pushToast('พลังงาน Omnitrix ไม่พอ', 'รอพลังงานฟื้นฟู', '#f59e0b');
      return false;
    }
    set({ watchEnergy: Math.max(0, state.watchEnergy - amount) });
    return true;
  },

  setCooldown: (abilityId, seconds) => {
    set((s) => ({
      cooldowns: { ...s.cooldowns, [abilityId]: Date.now() + seconds * 1000 },
    }));
  },

  isAbilityReady: (abilityId) => {
    const readyAt = get().cooldowns[abilityId] || 0;
    return Date.now() >= readyAt;
  },

  setCombo: (count) => set({ comboCount: count }),

  setLockedTarget: (name, hpPct = 0) => set({ lockedTargetName: name, lockedTargetHpPct: hpPct }),

  damageEnemy: (enemyId, rawAmount, isCrit = false) => {
    const state = get();
    const idx = state.enemies.findIndex((e) => e.id === enemyId);
    if (idx === -1) return;
    const target = state.enemies[idx];
    if (!target.alive) return;

    const form = state.currentForm;
    const masteryMult = form !== 'human' ? 1 + (state.mastery[form]?.skillRank - 1) * 0.16 : 1;
    const levelMult = 1 + (state.playerLevel - 1) * 0.08;
    const trackingBonus = performance.now() < runtime.trackingUntil ? 1.25 : 1;
    const critMult = isCrit ? 1.45 : 1;
    const dmg = Math.max(4, Math.round(rawAmount * masteryMult * levelMult * trackingBonus * critMult));

    const nextHp = Math.max(0, target.hp - dmg);
    const killed = nextHp <= 0;
    const er = runtime.enemies.get(enemyId);
    if (er) {
      er.hitFlashUntil = performance.now() + 180;
      const pos: [number, number, number] = [er.position.x, er.position.y + 1.6, er.position.z];
      state.pushDamageNumber(dmg, pos, isCrit ? '#facc15' : FORMS[form].glowColor, isCrit);
      spawnParticles(pos, FORMS[form].glowColor, killed ? 32 : 12, killed ? 8 : 5, 0.22);
    }

    let nextPhase = target.phase ?? 1;
    if (target.isBoss && !killed && nextPhase === 1 && nextHp <= target.maxHp * 0.5) {
      nextPhase = 2;
      audioManager.playBossRoar();
      triggerCameraShake(0.6);
      state.pushToast(`${target.name} — PHASE 2!`, 'บอสเข้าสู่โหมดคลั่ง พลังโจมตีเพิ่มขึ้น!', '#ef4444');
    }

    const updated = [...state.enemies];
    updated[idx] = {
      ...target,
      hp: nextHp,
      phase: nextPhase,
      alive: !killed,
      respawnAt: killed && !target.isBoss ? Date.now() + 24000 : 0,
    };

    if (killed) {
      audioManager.playEnemyDeath();
      if (runtime.lockedEnemyId === enemyId) {
        runtime.lockedEnemyId = null;
      }
    } else {
      audioManager.playHit();
    }

    set({
      enemies: updated,
      ...(killed && runtime.lockedEnemyId === null ? { lockedTargetName: null, lockedTargetHpPct: 0 } : {}),
    });

    if (killed) {
      state.addExperience(target.xpReward, state.currentForm);
      state.progressMission('kill', target.type, 1);
      state.progressMission('kill_zone', target.zone, 1);

      if (target.isBoss && target.bossId) {
        const meta = BOSS_META[target.bossId];
        const nextDefeated = state.defeatedBossIds.includes(target.bossId)
          ? state.defeatedBossIds
          : [...state.defeatedBossIds, target.bossId];

        set({
          defeatedBossIds: nextDefeated,
          activeBossId: null,
          alienCores: state.alienCores + meta.coreReward,
        });
        audioManager.playMissionComplete();
        state.pushToast(
          `BOSS DEFEATED: ${meta.name}!`,
          `ได้รับ +${meta.xpReward} XP และ +${meta.coreReward} Omni Cores`,
          '#facc15'
        );
        state.progressMission('boss', target.bossId, 1);

        if (target.bossId === 'void_sovereign') {
          setTimeout(() => {
            if (document.pointerLockElement) document.exitPointerLock();
            set({ phase: 'victory' });
          }, 1800);
        }
        state.saveGame(true);
      }
    }
  },

  setActiveBoss: (bossId) => {
    const prev = get().activeBossId;
    if (prev === bossId) return;
    if (bossId) {
      const meta = BOSS_META[bossId];
      audioManager.playBossRoar();
      triggerCameraShake(0.45);
      set({
        activeBossId: bossId,
        bossIntroBanner: {
          name: meta.name,
          title: meta.title,
          color: meta.color,
          until: Date.now() + 3400,
        },
      });
    } else {
      set({ activeBossId: null });
    }
  },

  enterZone: (zone) => {
    const state = get();
    if (state.currentZone === zone) return;
    const meta = ZONES[zone];
    const isNew = !state.visitedZones.includes(zone);
    const nextVisited = isNew ? [...state.visitedZones, zone] : state.visitedZones;

    set({
      currentZone: zone,
      visitedZones: nextVisited,
      zoneBanner: {
        name: meta.name,
        thaiName: meta.thaiName,
        subtitle: meta.subtitle,
        color: meta.color,
        until: Date.now() + 3600,
      },
    });

    state.progressMission('visit', zone, 1);
    if (isNew) {
      state.progressMission('visit', 'any', 1);
      state.addExperience(60);
      state.pushToast(`ค้นพบพื้นที่ใหม่: ${meta.name}`, '+60 XP', meta.color);
    }
  },

  collectCore: (coreId) => {
    const state = get();
    if (state.collectedCoreIds.includes(coreId)) return;
    audioManager.playCollect();
    set({
      collectedCoreIds: [...state.collectedCoreIds, coreId],
      alienCores: state.alienCores + 1,
      watchEnergy: state.maxWatchEnergy,
    });
    state.addExperience(55);
    state.pushToast('เก็บ OMNITRIX ENERGY CORE!', '+1 Core | พลังงาน Omnitrix เต็ม 100%', '#39ff14');
    state.progressMission('collect', coreId, 1);
    state.saveGame(true);
  },

  hackTerminal: (terminalId) => {
    const state = get();
    if (state.hackedTerminalIds.includes(terminalId)) return;
    audioManager.playMissionComplete();
    set({
      hackedTerminalIds: [...state.hackedTerminalIds, terminalId],
      alienCores: state.alienCores + 2,
      watchEnergy: state.maxWatchEnergy,
    });
    state.addExperience(95, state.currentForm);
    state.pushToast(
      'TECH TERMINAL HACKED!',
      'ได้รับ +2 Omni Cores และ +95 XP ด้วยพลังเทคโนโลยี!',
      '#84cc16'
    );
  },

  talkToNPC: (npcId, npcName, npcRole, lines) => {
    if (document.pointerLockElement) document.exitPointerLock();
    audioManager.playWatchDial();
    set({
      phase: 'dialogue',
      activeDialogue: { npcId, npcName, npcRole, lines, index: 0 },
    });
    get().progressMission('talk', npcId, 1);
  },

  advanceDialogue: () => {
    const dlg = get().activeDialogue;
    if (!dlg) return;
    if (dlg.index + 1 < dlg.lines.length) {
      set({ activeDialogue: { ...dlg, index: dlg.index + 1 } });
    } else {
      set({ activeDialogue: null, phase: 'playing' });
    }
  },

  setNearbyInteract: (item) => {
    const cur = get().nearbyInteract;
    if (cur?.id === item?.id && cur?.type === item?.type) return;
    set({ nearbyInteract: item });
  },

  progressMission: (type, targetId, amount = 1) => {
    const state = get();
    let changed = false;
    const completedNow: MissionDef[] = [];

    const nextMissions = state.missions.map((m) => {
      if (m.status !== 'active') return m;
      let mChanged = false;
      const nextObjs = m.objectives.map((o) => {
        if (o.currentCount >= o.targetCount) return o;
        if (o.type !== type) return o;
        if (o.targetId && o.targetId !== 'any' && o.targetId !== targetId) return o;
        if (o.targetId === 'any' && targetId !== 'any') return o;
        mChanged = true;
        return { ...o, currentCount: Math.min(o.targetCount, o.currentCount + amount) };
      });
      if (!mChanged) return m;
      changed = true;
      const allDone = nextObjs.every((o) => o.currentCount >= o.targetCount);
      const updatedM: MissionDef = {
        ...m,
        objectives: nextObjs,
        status: allDone ? 'completed' : 'active',
      };
      if (allDone) completedNow.push(updatedM);
      return updatedM;
    });

    if (!changed) return;

    const completedIds = new Set(nextMissions.filter((m) => m.status === 'completed').map((m) => m.id));
    const unlockedMissions = nextMissions.map((m) => {
      if (m.status === 'locked' && m.prerequisiteId && completedIds.has(m.prerequisiteId)) {
        return { ...m, status: 'active' as const };
      }
      return m;
    });

    set({ missions: unlockedMissions });

    for (const cm of completedNow) {
      audioManager.playMissionComplete();
      set((s) => ({ alienCores: s.alienCores + cm.coreReward }));
      get().addExperience(cm.xpReward);
      get().pushToast(
        `MISSION COMPLETED: ${cm.title}`,
        `+${cm.xpReward} XP • +${cm.coreReward} Omni Cores`,
        '#39ff14'
      );
      get().saveGame(true);
    }
  },

  addExperience: (xp, alienForm) => {
    const state = get();
    let totalXp = state.experience + xp;
    let lvl = state.playerLevel;
    let leveledUp = false;
    while (totalXp >= lvl * 180) {
      totalXp -= lvl * 180;
      lvl += 1;
      leveledUp = true;
    }

    const nextMastery = { ...state.mastery };
    if (alienForm && alienForm !== 'human') {
      const m = { ...nextMastery[alienForm] };
      m.xp += xp;
      while (m.xp >= m.level * 120) {
        m.xp -= m.level * 120;
        m.level += 1;
        state.pushToast(
          `${FORMS[alienForm].name} MASTERY LV.${m.level}!`,
          'พลังชีวิตและความเสียหายเพิ่มขึ้น',
          FORMS[alienForm].glowColor
        );
      }
      nextMastery[alienForm] = m;
    }

    const formDef = FORMS[state.currentForm];
    const nextMaxHp =
      formDef.stats.maxHealth +
      (lvl - 1) * 14 +
      (state.currentForm !== 'human' ? (nextMastery[state.currentForm].level - 1) * 12 : 0);

    set({
      playerLevel: lvl,
      experience: totalXp,
      mastery: nextMastery,
      maxHp: nextMaxHp,
      hp: leveledUp ? nextMaxHp : state.hp,
    });

    if (leveledUp) {
      audioManager.playMissionComplete();
      state.pushToast(`LEVEL UP! LV.${lvl}`, 'พลังชีวิตเต็มและพลังโจมตีเพิ่มขึ้น!', '#facc15');
    }
  },

  upgradeAlienSkill: (alienId) => {
    const state = get();
    const cur = state.mastery[alienId];
    const cost = cur.skillRank * 2;
    if (state.alienCores < cost) {
      state.pushToast('Omni Core ไม่พอ', `ต้องใช้ ${cost} Cores`, '#ef4444');
      return;
    }
    audioManager.playCollect();
    set({
      alienCores: state.alienCores - cost,
      mastery: {
        ...state.mastery,
        [alienId]: { ...cur, skillRank: cur.skillRank + 1 },
      },
    });
    state.pushToast(
      `อัปเกรด ${FORMS[alienId].name} สำเร็จ!`,
      `Skill Rank ${cur.skillRank + 1} (+16% ดาเมจ)`,
      FORMS[alienId].glowColor
    );
    state.saveGame(true);
  },

  upgradeWatch: () => {
    const state = get();
    const cost = state.watchLevel * 3;
    if (state.alienCores < cost) {
      state.pushToast('Omni Core ไม่พอ', `ต้องใช้ ${cost} Cores`, '#ef4444');
      return;
    }
    audioManager.playMissionComplete();
    const nextLvl = state.watchLevel + 1;
    const nextMaxEnergy = 100 + (nextLvl - 1) * 25;
    set({
      alienCores: state.alienCores - cost,
      watchLevel: nextLvl,
      maxWatchEnergy: nextMaxEnergy,
      watchEnergy: nextMaxEnergy,
      maxFormTime: 90 + (nextLvl - 1) * 20,
    });
    state.pushToast(
      `CLASSIC OMNITRIX UPGRADED TO MK.${nextLvl}!`,
      'พลังงานสูงสุด ระยะเวลาแปลงร่าง และการชาร์จเพิ่มขึ้น',
      '#39ff14'
    );
    state.saveGame(true);
  },

  useInventoryItem: (itemId) => {
    const state = get();
    const idx = state.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1 || state.inventory[idx].quantity <= 0) return;

    const item = state.inventory[idx];
    if (item.id === 'med_cell') {
      state.healPlayer(Math.round(state.maxHp * 0.6));
      audioManager.playCollect();
      state.pushToast('ใช้ Plumber Med-Kit', 'ฟื้นฟู HP +60%', '#22c55e');
    } else if (item.id === 'energy_battery') {
      set({
        watchEnergy: state.maxWatchEnergy,
        formTimeLeft: state.currentForm !== 'human' ? state.maxFormTime : 0,
      });
      audioManager.playCollect();
      state.pushToast('ใช้ Omnitrix Power Cell', 'พลังงาน Omnitrix เต็ม 100%', '#39ff14');
    } else {
      return;
    }

    const nextInv = [...state.inventory];
    nextInv[idx] = { ...item, quantity: item.quantity - 1 };
    set({ inventory: nextInv });
  },

  pushDamageNumber: (amount, position, color, isCrit) => {
    set((s) => ({
      floatingDamages: [
        ...s.floatingDamages.slice(-14),
        { id: nextDmgId++, amount, position, color, isCrit, createdAt: Date.now() },
      ],
    }));
  },

  pushToast: (title, subtitle, color = '#39ff14') => {
    set((s) => ({
      toasts: [...s.toasts.slice(-3), { id: nextToastId++, title, subtitle, color, createdAt: Date.now() }],
    }));
  },

  updateSettings: (partial) => {
    const next = { ...get().settings, ...partial };
    audioManager.setSettings(next.masterVolume, next.musicVolume, next.sfxVolume, next.muted);
    set({ settings: next });
    get().saveGame(true);
  },

  saveGame: (silent = false) => {
    const s = get();
    const missionsMap: SaveData['missions'] = {};
    s.missions.forEach((m) => {
      missionsMap[m.id] = {
        status: m.status,
        counts: m.objectives.map((o) => o.currentCount),
      };
    });

    const data: SaveData = {
      version: SAVE_VERSION,
      timestamp: Date.now(),
      playerPosition: [
        Number(runtime.playerPos.x.toFixed(2)),
        Number(runtime.playerPos.y.toFixed(2)),
        Number(runtime.playerPos.z.toFixed(2)),
      ],
      currentForm: s.currentForm,
      unlockedAliens: s.unlockedAliens,
      watchUnlocked: true,
      watchLevel: s.watchLevel,
      playerLevel: s.playerLevel,
      experience: s.experience,
      hp: Math.round(s.hp),
      maxHp: s.maxHp,
      watchEnergy: Math.round(s.watchEnergy),
      maxWatchEnergy: s.maxWatchEnergy,
      alienCores: s.alienCores,
      mastery: s.mastery,
      missions: missionsMap,
      visitedZones: s.visitedZones,
      collectedCoreIds: s.collectedCoreIds,
      defeatedBossIds: s.defeatedBossIds,
      inventory: s.inventory,
      settings: s.settings,
    };

    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
      set({ hasSave: true });
      if (!silent) {
        s.pushToast('บันทึกเกมเรียบร้อย', 'ข้อมูลถูกเซฟลง LocalStorage แล้ว', '#39ff14');
      }
    } catch {
      if (!silent) {
        s.pushToast('ไม่สามารถบันทึกข้อมูลได้', 'พื้นที่จัดเก็บเบราว์เซอร์เต็มหรือถูกปิดกั้น', '#ef4444');
      }
    }
  },

  resetSave: () => {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore
    }
    set({ hasSave: false });
    get().pushToast('รีเซ็ตข้อมูลเซฟแล้ว', 'เริ่มเกมใหม่ได้ทุกเมื่อ', '#f59e0b');
  },

  respawnPlayer: () => {
    const s = get();
    runtime.pendingTeleport = [0, 1.5, 14];
    runtime.playerPos.set(0, 1.5, 14);
    runtime.playerInvulnUntil = performance.now() + 2000;
    set({
      phase: 'playing',
      currentForm: 'human',
      maxHp: FORMS.human.stats.maxHealth + (s.playerLevel - 1) * 14,
      hp: FORMS.human.stats.maxHealth + (s.playerLevel - 1) * 14,
      watchEnergy: s.maxWatchEnergy,
      activeBossId: null,
    });
    s.pushToast('ฟื้นคืนชีพที่ Nova City', 'เตรียมพร้อมแล้วกด [Q] ลุยใหม่!', '#39ff14');
  },
}));
