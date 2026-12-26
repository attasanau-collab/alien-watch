import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  AlienId,
  AlienModelConfig,
  AlienModelOverride,
  AnimationMapping,
  AssetLoadStatus,
} from '../core/types';
import { ALIEN_IDS, FORMS } from '../aliens/alienData';

const OVERRIDES_STORAGE_KEY = 'ben10_classic_model_overrides_v1';

export interface AlienAssetDiagnostics {
  alienId: AlienId;
  name: string;
  modelPath: string;
  resolvedPath: string | null;
  status: AssetLoadStatus;
  animationClips: string[];
  hasSkeleton: boolean;
  skinnedMeshCount: number;
  meshCount: number;
  materialCount: number;
  textureCount: number;
  textureStatus: 'OK' | 'NO_TEXTURES' | 'UNKNOWN';
  missingFiles: string[];
  errorMessage: string | null;
  lastCheckedAt: number;
}

export interface CachedAlienAsset {
  gltf: GLTF;
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  diagnostics: AlienAssetDiagnostics;
}

type Listener = () => void;

/**
 * Dynamic GLB / GLTF Model Loader & Cache for all 10 Ben 10 Classic Aliens.
 * - Uses Three.js GLTFLoader + SkeletonUtils.clone for safe SkinnedMesh reuse
 * - Properly distinguishes missing files from Vite/Vercel SPA HTML fallback responses
 * - Caches loaded models in memory (never reloads on every transformation)
 * - Supports runtime Scale, PositionOffset, RotationOffset & AnimationMapping overrides
 * - Disposes GPU geometries, materials & textures cleanly on reload/unmount
 */
class AlienModelLoaderManager {
  private loader = new GLTFLoader();
  private cache = new Map<AlienId, CachedAlienAsset>();
  private diagnostics = new Map<AlienId, AlienAssetDiagnostics>();
  private inflight = new Map<AlienId, Promise<CachedAlienAsset | null>>();
  private overrides: Partial<Record<AlienId, AlienModelOverride>> = {};
  private listeners = new Set<Listener>();
  private version = 0;

  constructor() {
    this.loadOverridesFromStorage();
    for (const id of ALIEN_IDS) {
      const cfg = FORMS[id].modelConfig;
      this.diagnostics.set(id, {
        alienId: id,
        name: FORMS[id].name,
        modelPath: cfg.modelPath,
        resolvedPath: null,
        status: 'IDLE',
        animationClips: [],
        hasSkeleton: false,
        skinnedMeshCount: 0,
        meshCount: 0,
        materialCount: 0,
        textureCount: 0,
        textureStatus: 'UNKNOWN',
        missingFiles: [cfg.modelPath],
        errorMessage: null,
        lastCheckedAt: 0,
      });
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getVersion(): number {
    return this.version;
  }

  private notify() {
    this.version += 1;
    this.listeners.forEach((fn) => fn());
  }

  private loadOverridesFromStorage() {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(OVERRIDES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.overrides = parsed;
        }
      }
    } catch {
      this.overrides = {};
    }
  }

  private saveOverridesToStorage() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(this.overrides));
    } catch {
      // ignore storage quota errors
    }
  }

  public getEffectiveConfig(id: AlienId): AlienModelConfig {
    const base = FORMS[id].modelConfig;
    const ov = this.overrides[id];
    if (!ov) return base;
    return {
      ...base,
      scale: ov.scale ?? base.scale,
      positionOffset: ov.positionOffset ?? base.positionOffset,
      rotationOffset: ov.rotationOffset ?? base.rotationOffset,
      animationMapping: { ...base.animationMapping, ...(ov.animationMapping || {}) },
    };
  }

  public updateOverride(id: AlienId, partial: AlienModelOverride) {
    const cur = this.overrides[id] || {};
    this.overrides[id] = {
      ...cur,
      ...partial,
      animationMapping: partial.animationMapping
        ? { ...(cur.animationMapping || {}), ...partial.animationMapping }
        : cur.animationMapping,
    };
    this.saveOverridesToStorage();
    this.notify();
  }

  public resetOverride(id: AlienId) {
    delete this.overrides[id];
    this.saveOverridesToStorage();
    this.notify();
  }

  public getDiagnostics(id: AlienId): AlienAssetDiagnostics {
    return this.diagnostics.get(id)!;
  }

  public getAllDiagnostics(): AlienAssetDiagnostics[] {
    return ALIEN_IDS.map((id) => this.diagnostics.get(id)!);
  }

  public getCached(id: AlienId): CachedAlienAsset | null {
    return this.cache.get(id) ?? null;
  }

  /**
   * Creates an independent animated clone of a cached SkinnedMesh/Group
   * using SkeletonUtils so transforming or previewing never mutates the cache.
   */
  public cloneCachedScene(id: AlienId): THREE.Object3D | null {
    const entry = this.cache.get(id);
    if (!entry) return null;
    const cloned = SkeletonUtils.clone(entry.scene);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return cloned;
  }

  /**
   * Probes whether a URL is a real GLB/GLTF file (not an SPA HTML 200 fallback!).
   */
  private async probeAssetFile(url: string): Promise<{ exists: boolean; reason?: string }> {
    try {
      const res = await fetch(url, { method: 'GET', cache: 'no-store' });
      if (!res.ok) {
        return { exists: false, reason: `HTTP ${res.status}` };
      }
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        // Vite dev/preview & Vercel SPA rewrites return index.html for missing files!
        return { exists: false, reason: 'File not found (SPA HTML fallback)' };
      }
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 12) {
        return { exists: false, reason: 'Empty or invalid file' };
      }
      if (url.endsWith('.glb')) {
        // Verify GLB magic header "glTF" (0x46546C67)
        const view = new DataView(buf);
        const magic = view.getUint32(0, true);
        if (magic !== 0x46546c67) {
          return { exists: false, reason: 'Invalid GLB binary header' };
        }
      } else if (url.endsWith('.gltf')) {
        const textHead = new TextDecoder().decode(buf.slice(0, 64)).trim();
        if (!textHead.startsWith('{')) {
          return { exists: false, reason: 'Invalid GLTF JSON header' };
        }
      }
      return { exists: true };
    } catch (err) {
      return { exists: false, reason: err instanceof Error ? err.message : 'Network error' };
    }
  }

  public async loadAlienModel(id: AlienId, forceReload = false): Promise<CachedAlienAsset | null> {
    if (!forceReload && this.cache.has(id)) {
      return this.cache.get(id)!;
    }
    if (!forceReload && this.inflight.has(id)) {
      return this.inflight.get(id)!;
    }

    if (forceReload) {
      this.disposeAsset(id);
    }

    const cfg = FORMS[id].modelConfig;
    const prev = this.diagnostics.get(id)!;
    this.diagnostics.set(id, {
      ...prev,
      status: 'LOADING',
      errorMessage: null,
      lastCheckedAt: Date.now(),
    });
    this.notify();

    const task = (async (): Promise<CachedAlienAsset | null> => {
      // Check primary .glb first, then .gltf fallback
      const glbCheck = await this.probeAssetFile(cfg.modelPath);
      let resolvedPath: string | null = null;

      if (glbCheck.exists) {
        resolvedPath = cfg.modelPath;
      } else {
        const gltfCheck = await this.probeAssetFile(cfg.gltfFallbackPath);
        if (gltfCheck.exists) {
          resolvedPath = cfg.gltfFallbackPath;
        }
      }

      if (!resolvedPath) {
        this.diagnostics.set(id, {
          ...this.diagnostics.get(id)!,
          status: 'MISSING',
          resolvedPath: null,
          animationClips: [],
          hasSkeleton: false,
          skinnedMeshCount: 0,
          meshCount: 0,
          materialCount: 0,
          textureCount: 0,
          textureStatus: 'UNKNOWN',
          missingFiles: [cfg.modelPath],
          errorMessage: `Missing file: public${cfg.modelPath}`,
          lastCheckedAt: Date.now(),
        });
        this.notify();
        return null;
      }

      try {
        const cacheBusted = forceReload ? `${resolvedPath}?t=${Date.now()}` : resolvedPath;
        const gltf = await this.loader.loadAsync(cacheBusted);
        const scene = gltf.scene;
        const animations = gltf.animations || [];

        let meshCount = 0;
        let skinnedMeshCount = 0;
        let hasSkeleton = false;
        const materials = new Set<THREE.Material>();
        const textures = new Set<THREE.Texture>();

        scene.traverse((obj) => {
          if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
            skinnedMeshCount += 1;
            hasSkeleton = true;
          }
          if ((obj as THREE.Mesh).isMesh) {
            meshCount += 1;
            const m = (obj as THREE.Mesh).material;
            const matList = Array.isArray(m) ? m : [m];
            matList.forEach((mat) => {
              if (!mat) return;
              materials.add(mat);
              const std = mat as THREE.MeshStandardMaterial;
              [std.map, std.normalMap, std.roughnessMap, std.metalnessMap, std.emissiveMap, std.aoMap].forEach(
                (tex) => {
                  if (tex) textures.add(tex);
                }
              );
            });
          }
        });

        const diag: AlienAssetDiagnostics = {
          alienId: id,
          name: FORMS[id].name,
          modelPath: cfg.modelPath,
          resolvedPath,
          status: 'LOADED',
          animationClips: animations.map((c) => c.name || 'UnnamedClip'),
          hasSkeleton,
          skinnedMeshCount,
          meshCount,
          materialCount: materials.size,
          textureCount: textures.size,
          textureStatus: textures.size > 0 ? 'OK' : 'NO_TEXTURES',
          missingFiles: [],
          errorMessage: null,
          lastCheckedAt: Date.now(),
        };

        const cached: CachedAlienAsset = {
          gltf,
          scene,
          animations,
          diagnostics: diag,
        };

        this.cache.set(id, cached);
        this.diagnostics.set(id, diag);
        this.notify();
        return cached;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to parse GLB/GLTF';
        this.diagnostics.set(id, {
          ...this.diagnostics.get(id)!,
          status: 'ERROR',
          resolvedPath,
          errorMessage: msg,
          missingFiles: [],
          lastCheckedAt: Date.now(),
        });
        this.notify();
        return null;
      } finally {
        this.inflight.delete(id);
      }
    })();

    this.inflight.set(id, task);
    return task;
  }

  public async validateAllAssets(forceReload = false): Promise<AlienAssetDiagnostics[]> {
    await Promise.all(ALIEN_IDS.map((id) => this.loadAlienModel(id, forceReload)));
    return this.getAllDiagnostics();
  }

  public disposeAsset(id: AlienId) {
    const entry = this.cache.get(id);
    if (!entry) return;
    entry.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => {
          if (!mat) return;
          const std = mat as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.normalMap?.dispose();
          std.roughnessMap?.dispose();
          std.metalnessMap?.dispose();
          std.emissiveMap?.dispose();
          std.aoMap?.dispose();
          mat.dispose();
        });
      }
    });
    this.cache.delete(id);
  }

  public disposeAll() {
    for (const id of ALIEN_IDS) {
      this.disposeAsset(id);
    }
  }
}

export const alienModelLoader = new AlienModelLoaderManager();

export function resolveAnimationClip(
  clips: THREE.AnimationClip[],
  stateKey: keyof AnimationMapping,
  customMapping: AnimationMapping
): THREE.AnimationClip | null {
  if (!clips.length) return null;

  // 1. Exact user-configured mapping takes highest priority
  const mappedName = customMapping[stateKey];
  if (mappedName) {
    const exact = clips.find((c) => c.name === mappedName);
    if (exact) return exact;
  }

  // 2. Smart auto-matching against standard animation naming patterns
  const patterns: Record<keyof AnimationMapping, RegExp[]> = {
    idle: [/^idle$/i, /idle/i, /stand/i, /breathe/i],
    walk: [/^walk$/i, /walk/i, /move/i],
    run: [/^run$/i, /run/i, /jog/i],
    sprint: [/^sprint$/i, /sprint/i, /dash/i, /fast/i, /run/i],
    jump: [/^jump$/i, /jump/i, /leap/i],
    fall: [/^fall$/i, /fall/i, /air/i, /jump/i],
    attack: [/^attack$/i, /attack_?0?1/i, /punch/i, /strike/i, /slash/i, /bite/i, /hit/i],
    attack_01: [/attack_?0?1/i, /punch_?1/i, /combo_?1/i, /attack/i],
    attack_02: [/attack_?0?2/i, /punch_?2/i, /combo_?2/i, /attack/i],
    skill: [/^skill$/i, /special/i, /cast/i, /ability/i, /blast/i, /roar/i, /attack/i],
    fly: [/^fly$/i, /fly/i, /hover/i, /glide/i, /float/i],
    swim: [/^swim$/i, /swim/i, /dive/i],
    transform: [/^transform$/i, /transform/i, /pose/i, /spawn/i, /intro/i],
  };

  const regexList = patterns[stateKey] || [];
  for (const rx of regexList) {
    const match = clips.find((c) => rx.test(c.name));
    if (match) return match;
  }

  return null;
}
