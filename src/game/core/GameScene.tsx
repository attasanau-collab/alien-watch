import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { GRAPHICS_PRESETS } from './constants';
import { useGameStore } from '../../stores/useGameStore';
import { NovaFrontierWorld } from '../world/NovaFrontierWorld';
import { PlayerController } from '../player/PlayerController';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { TransformationFX } from '../transformation/TransformationFX';
import { ParticlePool } from '../effects/ParticlePool';
import { CombatSystem } from '../combat/CombatSystem';
import { EnemySystem } from '../enemies/EnemySystem';
import { NPCAndCollectibleSystem } from '../missions/NPCSystem';

export const GameScene: React.FC = () => {
  const graphicsQuality = useGameStore((s) => s.settings.graphicsQuality);
  const phase = useGameStore((s) => s.phase);
  const preset = GRAPHICS_PRESETS[graphicsQuality];

  const physicsPaused =
    phase === 'paused' ||
    phase === 'menu' ||
    phase === 'gameover' ||
    phase === 'victory' ||
    phase === 'asset_manager';

  return (
    <div style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', background: '#040814' }}>
      <Canvas
        shadows={preset.shadows}
        dpr={preset.dpr}
        camera={{ fov: 56, near: 0.2, far: 360, position: [0, 12, 26] }}
        gl={{ antialias: graphicsQuality !== 'LOW', powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <Physics gravity={[0, -24, 0]} paused={physicsPaused}>
            <NovaFrontierWorld />
            <PlayerController />
          </Physics>

          <ThirdPersonCamera />
          <TransformationFX />
          <ParticlePool />
          <CombatSystem />
          <EnemySystem />
          <NPCAndCollectibleSystem />

          {preset.bloom && (
            <EffectComposer multisampling={0}>
              <Bloom mipmapBlur luminanceThreshold={1.05} intensity={0.62} />
            </EffectComposer>
          )}
        </Suspense>
      </Canvas>
    </div>
  );
};
