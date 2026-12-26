import * as THREE from 'three';
import { AnimationMapping, AnimationStateKey } from '../core/types';
import { resolveAnimationClip } from '../assets/AlienModelLoader';

const ONE_SHOT_STATES = new Set<AnimationStateKey>([
  'attack',
  'attack_01',
  'attack_02',
  'skill',
  'transform',
  'jump',
]);

const STATE_PRIORITY: Record<AnimationStateKey, number> = {
  idle: 1,
  walk: 2,
  run: 3,
  sprint: 4,
  swim: 4,
  fly: 4,
  fall: 5,
  jump: 6,
  attack: 8,
  attack_01: 8,
  attack_02: 8,
  skill: 9,
  transform: 10,
};

/**
 * Embedded GLB/GLTF Animation Controller with:
 * - Automatic AnimationClip matching + custom AnimationMapping overrides
 * - Crossfade & Blending
 * - Looping & One-Shot playback
 * - Priority locking (e.g., Transform / Skill / Attack won't be interrupted by Idle)
 * - Missing animation detection + subtle non-destructive root motion fallback when model has 0 clips
 */
export class AlienAnimationController {
  private mixer: THREE.AnimationMixer;
  private clips: THREE.AnimationClip[];
  private mapping: AnimationMapping;
  private actions = new Map<AnimationStateKey, THREE.AnimationAction>();
  private currentState: AnimationStateKey | null = null;
  private currentAction: THREE.AnimationAction | null = null;
  private lockUntil = 0;

  public readonly matchedStates: AnimationStateKey[] = [];
  public readonly missingStates: AnimationStateKey[] = [];

  constructor(root: THREE.Object3D, clips: THREE.AnimationClip[], mapping: AnimationMapping = {}) {
    this.mixer = new THREE.AnimationMixer(root);
    this.clips = clips;
    this.mapping = mapping;
    this.rebuildActions();
  }

  public updateMapping(mapping: AnimationMapping) {
    this.mapping = mapping;
    this.rebuildActions();
  }

  private rebuildActions() {
    this.actions.clear();
    this.matchedStates.length = 0;
    this.missingStates.length = 0;

    const allKeys: AnimationStateKey[] = [
      'idle',
      'walk',
      'run',
      'sprint',
      'jump',
      'fall',
      'attack',
      'attack_01',
      'attack_02',
      'skill',
      'fly',
      'swim',
      'transform',
    ];

    for (const key of allKeys) {
      const clip = resolveAnimationClip(this.clips, key, this.mapping);
      if (clip) {
        const action = this.mixer.clipAction(clip);
        if (ONE_SHOT_STATES.has(key)) {
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
        } else {
          action.setLoop(THREE.LoopRepeat, Infinity);
        }
        this.actions.set(key, action);
        this.matchedStates.push(key);
      } else {
        this.missingStates.push(key);
      }
    }
  }

  public hasAnyClips(): boolean {
    return this.clips.length > 0 && this.actions.size > 0;
  }

  public play(state: AnimationStateKey, fadeSeconds = 0.16) {
    const now = performance.now();

    // Respect higher-priority one-shot lock
    if (
      this.currentState &&
      now < this.lockUntil &&
      STATE_PRIORITY[state] < STATE_PRIORITY[this.currentState]
    ) {
      return;
    }

    // Never attempt to play a non-existent animation clip
    let targetState: AnimationStateKey = state;
    let nextAction = this.actions.get(targetState);
    if (!nextAction && (state === 'sprint' || state === 'run')) {
      nextAction = this.actions.get('run') || this.actions.get('walk') || this.actions.get('idle');
    } else if (!nextAction && state !== 'idle') {
      nextAction = this.actions.get('idle');
      targetState = 'idle';
    }
    if (!nextAction) return;

    if (this.currentAction === nextAction && !ONE_SHOT_STATES.has(state)) {
      return;
    }

    nextAction.reset();
    nextAction.enabled = true;
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);

    if (this.currentAction && this.currentAction !== nextAction) {
      this.currentAction.crossFadeTo(nextAction, fadeSeconds, false);
    }
    nextAction.play();

    this.currentAction = nextAction;
    this.currentState = targetState;

    if (ONE_SHOT_STATES.has(state)) {
      const durMs = Math.min(1200, Math.max(220, nextAction.getClip().duration * 850));
      this.lockUntil = now + durMs;
    } else {
      this.lockUntil = 0;
    }
  }

  public update(dt: number) {
    this.mixer.update(dt);
  }

  public dispose() {
    this.mixer.stopAllAction();
    this.actions.clear();
  }
}
