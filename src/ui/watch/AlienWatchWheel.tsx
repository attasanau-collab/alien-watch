import React, { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Eye,
  Flame,
  FolderCog,
  Ghost,
  Hammer,
  Hexagon,
  PawPrint,
  User,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ALIEN_IDS, FORMS } from '../../game/aliens/alienData';
import { AlienCharacterModel } from '../../game/aliens/AlienModels';
import { alienModelLoader } from '../../game/assets/AlienModelLoader';
import { AlienId } from '../../game/core/types';
import { useGameStore } from '../../stores/useGameStore';

function getClassicAlienIcon(id: AlienId) {
  switch (id) {
    case 'heatblast':
      return Flame;
    case 'wildmutt':
      return PawPrint;
    case 'diamondhead':
      return Hexagon;
    case 'xlr8':
      return Zap;
    case 'greymatter':
      return Eye;
    case 'fourarms':
      return Hammer;
    case 'stinkfly':
      return Wind;
    case 'ripjaws':
      return Waves;
    case 'upgrade':
      return Cpu;
    case 'ghostfreak':
      return Ghost;
  }
}

/**
 * Authentic Ben 10 Classic Omnitrix Selection Wheel.
 * Features classic black/silver Omnitrix dial housing, neon green hourglass glow,
 * 10 Classic Alien icons around the rotating dial, real GLB 3D preview (when loaded)
 * or honest Missing Asset hologram indicator, full stats & abilities, and instant transform.
 */
export const AlienWatchWheel: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const currentForm = useGameStore((s) => s.currentForm);
  const selectedIndex = useGameStore((s) => s.selectedWatchIndex);
  const watchEnergy = useGameStore((s) => s.watchEnergy);
  const maxWatchEnergy = useGameStore((s) => s.maxWatchEnergy);
  const mastery = useGameStore((s) => s.mastery);
  const selectWatchIndex = useGameStore((s) => s.selectWatchIndex);
  const rotateWatchIndex = useGameStore((s) => s.rotateWatchIndex);
  const transformTo = useGameStore((s) => s.transformTo);
  const closeWatchWheel = useGameStore((s) => s.closeWatchWheel);
  const openAssetManager = useGameStore((s) => s.openAssetManager);

  const [, setLoaderTick] = useState(0);

  useEffect(() => {
    if (phase !== 'watch') return;
    const unsub = alienModelLoader.subscribe(() => setLoaderTick((v) => v + 1));
    const selectedId = ALIEN_IDS[selectedIndex] || ALIEN_IDS[0];
    alienModelLoader.loadAlienModel(selectedId).catch(() => {});
    return unsub;
  }, [phase, selectedIndex]);

  if (phase !== 'watch') return null;

  const selectedId = ALIEN_IDS[selectedIndex] || ALIEN_IDS[0];
  const alien = FORMS[selectedId];
  const m = mastery[selectedId];
  const diag = alienModelLoader.getDiagnostics(selectedId);
  const SelectedIcon = getClassicAlienIcon(selectedId);

  return (
    <div
      className="ui-interactive"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at center, rgba(57, 255, 20, 0.16), rgba(3, 8, 16, 0.92) 72%)',
        backdropFilter: 'blur(9px)',
        padding: 14,
        animation: 'popScale 0.16s ease-out',
      }}
    >
      <div
        className="sci-panel"
        style={{
          width: 'min(980px, 96vw)',
          maxHeight: '94vh',
          overflowY: 'auto',
          padding: '14px 20px',
          borderColor: '#39ff14',
          boxShadow: '0 0 44px rgba(57, 255, 20, 0.28), inset 0 0 26px rgba(57, 255, 20, 0.08)',
        }}
      >
        {/* Top Omnitrix Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.2em', color: '#39ff14', fontWeight: 900 }}>
              CLASSIC OMNITRIX // BEN 10 ORIGINAL SERIES
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              หมุนเลือกเอเลี่ยนทั้ง 10 ตัว (A/D หรือ Scroll หรือคลิกวงล้อ) • พลังงาน Omnitrix: {Math.round(watchEnergy)}/
              {maxWatchEnergy}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="sci-btn secondary"
              style={{ padding: '6px 11px', fontSize: 11, borderColor: 'rgba(57,255,20,0.45)', color: '#86efac' }}
              onClick={openAssetManager}
            >
              <FolderCog size={14} /> Asset Manager [M]
            </button>
            <button
              className="sci-btn secondary"
              style={{ padding: '6px 11px', fontSize: 11 }}
              onClick={closeWatchWheel}
            >
              <X size={15} /> ยกเลิก [ESC / Q]
            </button>
          </div>
        </div>

        {/* 2-Column Layout */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 20,
            alignItems: 'center',
          }}
        >
          {/* LEFT: CLASSIC OMNITRIX DIAL HOUSING */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                position: 'relative',
                width: 316,
                height: 316,
                borderRadius: '50%',
                border: '6px solid #2b3440',
                outline: '3px solid #39ff14',
                background:
                  'radial-gradient(circle, rgba(57, 255, 20, 0.24) 0%, rgba(12, 24, 16, 0.94) 58%, #0c1118 100%)',
                boxShadow: '0 0 42px rgba(57, 255, 20, 0.38), inset 0 0 32px rgba(57, 255, 20, 0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {/* Classic Omnitrix Hourglass Background Silhouette */}
              <svg
                viewBox="0 0 100 100"
                style={{
                  position: 'absolute',
                  width: 196,
                  height: 196,
                  opacity: 0.2,
                  pointerEvents: 'none',
                }}
              >
                <polygon points="15,10 85,10 50,50 85,90 15,90 50,50" fill="#39ff14" />
              </svg>

              {/* Center Holographic Preview (Real 3D GLB when loaded, or Classic Green Hologram + Missing Badge) */}
              <div
                style={{
                  position: 'relative',
                  width: 174,
                  height: 174,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: '3px solid #39ff14',
                  background: 'radial-gradient(circle at 50% 35%, rgba(57,255,20,0.22), rgba(4, 14, 10, 0.95))',
                  boxShadow: 'inset 0 0 26px rgba(57,255,20,0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {diag.status === 'LOADED' ? (
                  <Canvas camera={{ position: [0, 1.25, 3.6], fov: 44 }} dpr={[1, 1.5]}>
                    <ambientLight intensity={1.2} />
                    <directionalLight position={[3, 5, 4]} intensity={1.8} />
                    <pointLight position={[-3, 2, 2]} color="#39ff14" intensity={5} />
                    <Suspense fallback={null}>
                      <group position={[0, -0.95, 0]}>
                        <AlienCharacterModel form={selectedId} previewMode />
                      </group>
                    </Suspense>
                  </Canvas>
                ) : (
                  <div style={{ textAlign: 'center', padding: 12 }}>
                    <SelectedIcon
                      size={52}
                      color="#39ff14"
                      style={{ filter: 'drop-shadow(0 0 12px #39ff14)', marginBottom: 6 }}
                    />
                    <div style={{ fontSize: 11, fontWeight: 900, color: '#f59e0b' }}>
                      {diag.status === 'LOADING' ? 'LOADING GLB...' : 'MISSING 3D MODEL'}
                    </div>
                    <div
                      style={{
                        fontSize: 9,
                        color: '#cbd5e1',
                        fontFamily: 'monospace',
                        marginTop: 2,
                        wordBreak: 'break-all',
                      }}
                    >
                      /assets/aliens/{selectedId}/model.glb
                    </div>
                  </div>
                )}
              </div>

              {/* 10 Classic Alien Selection Nodes around the Dial */}
              {ALIEN_IDS.map((id, idx) => {
                const aDef = FORMS[id];
                const Icon = getClassicAlienIcon(id);
                const angle = (idx / ALIEN_IDS.length) * Math.PI * 2 - Math.PI / 2;
                const radius = 128;
                const x = 152 + Math.cos(angle) * radius;
                const y = 152 + Math.sin(angle) * radius;
                const active = idx === selectedIndex;
                const st = alienModelLoader.getDiagnostics(id).status;

                return (
                  <button
                    key={id}
                    onClick={() => selectWatchIndex(idx)}
                    title={`${aDef.code} ${aDef.name} (${st})`}
                    style={{
                      position: 'absolute',
                      left: x - 24,
                      top: y - 24,
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      border: `2px solid ${active ? '#ffffff' : '#39ff14'}`,
                      background: active
                        ? 'radial-gradient(circle, #39ff14, #15803d)'
                        : 'rgba(8, 16, 12, 0.94)',
                      color: active ? '#021206' : '#39ff14',
                      fontWeight: 900,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: active ? '0 0 24px #39ff14' : '0 0 8px rgba(57,255,20,0.2)',
                      transform: active ? 'scale(1.18)' : 'scale(1)',
                      transition: 'all 0.14s ease',
                    }}
                  >
                    <Icon size={16} />
                    <span style={{ fontSize: 7, fontWeight: 900, marginTop: 1 }}>
                      {aDef.name.split(' ')[0].slice(0, 5).toUpperCase()}
                    </span>
                    {/* Tiny status dot: green = LOADED, amber = MISSING */}
                    <span
                      style={{
                        position: 'absolute',
                        top: 2,
                        right: 2,
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: st === 'LOADED' ? '#22c55e' : '#f59e0b',
                        border: '1px solid #020617',
                      }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Rotate Dial Buttons */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="sci-btn secondary" style={{ padding: '7px 14px', fontSize: 12 }} onClick={() => rotateWatchIndex(-1)}>
                <ChevronLeft size={16} /> หมุนซ้าย
              </button>
              <button className="sci-btn secondary" style={{ padding: '7px 14px', fontSize: 12 }} onClick={() => rotateWatchIndex(1)}>
                หมุนขวา <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* RIGHT: SELECTED CLASSIC ALIEN DETAILS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 900,
                      padding: '2px 8px',
                      borderRadius: 99,
                      background: 'rgba(57,255,20,0.16)',
                      border: '1px solid #39ff14',
                      color: '#39ff14',
                    }}
                  >
                    #{alien.code} • {alien.species.toUpperCase()} ({alien.homeworld})
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 99,
                      background: diag.status === 'LOADED' ? 'rgba(34,197,94,0.18)' : 'rgba(245,158,11,0.18)',
                      border: `1px solid ${diag.status === 'LOADED' ? '#22c55e' : '#f59e0b'}`,
                      color: diag.status === 'LOADED' ? '#4ade80' : '#fbbf24',
                    }}
                  >
                    {diag.status === 'LOADED' ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                    MODEL: {diag.status}
                  </span>
                  <span style={{ fontSize: 10, color: '#94a3b8' }}>
                    Mastery LV.{m.level}
                  </span>
                </div>
                <h2 style={{ fontSize: 25, fontWeight: 900, color: '#fff', marginTop: 3 }}>{alien.name}</h2>
                <div style={{ fontSize: 11, color: alien.glowColor, fontWeight: 700 }}>{alien.title}</div>
              </div>
            </div>

            <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45 }}>{alien.description}</p>

            {/* Stat Bars */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '6px 14px',
                padding: '9px 12px',
                borderRadius: 10,
                background: 'rgba(4, 10, 18, 0.78)',
                border: '1px solid rgba(57,255,20,0.2)',
              }}
            >
              {[
                { label: 'HP', val: alien.stats.maxHealth, max: 350 },
                { label: 'SPEED', val: Math.round(alien.stats.speed * 10), max: 165 },
                { label: 'ATTACK', val: alien.stats.attackPower, max: 52 },
                { label: 'DEFENSE', val: alien.stats.defense, max: 38 },
              ].map((s) => (
                <div key={s.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 2 }}>
                    <span style={{ color: '#94a3b8', fontWeight: 700 }}>{s.label}</span>
                    <span style={{ color: '#fff', fontWeight: 800 }}>{s.val}</span>
                  </div>
                  <div style={{ height: 5, background: 'rgba(255,255,255,0.1)', borderRadius: 4, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, (s.val / s.max) * 100)}%`,
                        height: '100%',
                        background: '#39ff14',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* 4 Classic Abilities */}
            <div style={{ display: 'grid', gap: 5 }}>
              {[...alien.abilities, alien.ultimate].map((ab) => (
                <div
                  key={ab.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 8,
                    background: ab.isUltimate ? 'rgba(57,255,20,0.12)' : 'rgba(12, 20, 34, 0.78)',
                    border: ab.isUltimate ? '1px solid rgba(57,255,20,0.6)' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: ab.isUltimate ? '#39ff14' : '#f8fafc' }}>
                      [{ab.key}] {ab.name} <span style={{ fontSize: 9, color: '#94a3b8' }}>({ab.slotLabel})</span>
                    </div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>{ab.description}</div>
                  </div>
                  <div style={{ fontSize: 10, color: '#39ff14', whiteSpace: 'nowrap', fontWeight: 800 }}>
                    DMG {ab.damage} • CD {ab.cooldown}s
                  </div>
                </div>
              ))}
            </div>

            {/* Confirm Slam Omnitrix Button */}
            <div style={{ display: 'flex', gap: 8, marginTop: 2, flexWrap: 'wrap' }}>
              <button
                className="sci-btn primary"
                style={{
                  flex: 1,
                  minWidth: 190,
                  background: 'linear-gradient(135deg, #39ff14, #16a34a)',
                  color: '#021206',
                }}
                onClick={() => transformTo(selectedId)}
              >
                <Zap size={17} /> กดหน้าปัดแปลงร่างเป็น {alien.name} [ENTER]
              </button>
              {currentForm !== 'human' && (
                <button className="sci-btn secondary" onClick={() => transformTo('human')}>
                  <User size={15} /> คืนร่าง Ben Tennyson
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
