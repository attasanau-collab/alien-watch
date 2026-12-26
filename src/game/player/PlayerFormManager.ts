import { ALIEN_IDS, FORMS } from '../aliens/alienData';
import { alienModelLoader } from '../assets/AlienModelLoader';
import { AlienDef, AlienId, ColliderConfig, FormId } from '../core/types';
import { useGameStore } from '../../stores/useGameStore';

/**
 * PlayerFormManager:
 * Centralized, extensible manager for Ben Tennyson & all 10 Ben 10 Classic Alien Forms.
 * Coordinates form inspection, model cache preloading, collider sizing, energy/cooldown checks,
 * and state transitions while strictly preserving player world position & camera orientation.
 */
export const PlayerFormManager = {
  getAllAlienIds(): AlienId[] {
    return ALIEN_IDS;
  },

  getCurrentFormId(): FormId {
    return useGameStore.getState().currentForm;
  },

  getFormDefinition(formId: FormId): AlienDef {
    return FORMS[formId] ?? FORMS.human;
  },

  getCurrentFormDefinition(): AlienDef {
    return FORMS[useGameStore.getState().currentForm];
  },

  getColliderForForm(formId: FormId): ColliderConfig {
    return (FORMS[formId] ?? FORMS.human).collider;
  },

  isAlienForm(): boolean {
    return useGameStore.getState().currentForm !== 'human';
  },

  canTransformNow(): { allowed: boolean; reason?: string } {
    const state = useGameStore.getState();
    if (Date.now() < state.watchCooldownUntil) {
      const rem = ((state.watchCooldownUntil - Date.now()) / 1000).toFixed(1);
      return { allowed: false, reason: `Omnitrix กำลังคูลดาวน์ (${rem}s)` };
    }
    if (state.watchEnergy < 12) {
      return { allowed: false, reason: 'พลังงาน Omnitrix ไม่เพียงพอ' };
    }
    return { allowed: true };
  },

  async transformTo(targetForm: FormId): Promise<void> {
    if (targetForm !== 'human') {
      // Ensure model is loaded/cached (or cleanly flagged MISSING) before/during swap
      await alienModelLoader.loadAlienModel(targetForm);
    }
    useGameStore.getState().transformTo(targetForm);
  },

  revertToHuman(notify = true): void {
    useGameStore.getState().revertToHuman(notify);
  },

  preloadAllAlienModels(): void {
    alienModelLoader.validateAllAssets(false).catch(() => {});
  },
};
