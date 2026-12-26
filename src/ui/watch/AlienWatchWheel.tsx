import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ChevronLeft, ChevronRight, Sparkles, User, X, Zap } from 'lucide-react';
import { ALIEN_IDS, FORMS } from '../../game/aliens/alienData';
import { AlienCharacterModel } from '../../game/aliens/AlienModels';
import { useGameStore } from '../../stores/useGameStore';

/**
 * Futuristic Holographic ALIEN WATCH Transformation Selector.
 * Displays all 10 unique Aliens on a glowing radial watch dial, live 3D rotating alien preview,
 * element badge, stats bars, abilities, Ultimate preview, Confirm Transform, Revert, and Cancel.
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

  if (phase !== 'watch') return null;

  const selectedId = ALIEN_IDS[selectedIndex] || ALIEN_IDS[0];
  const alien = FORMS[selectedId];
  const m = mastery[selectedId];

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
        background: 'radial-gradient(circle at center, rgba(0, 255, 136, 0.14), rgba(3, 8, 22, 0.88) 70%)',
        backdropFilter: 'blur(8px)',
        padding: 16,
        animation: 'popScale 0.18s ease-out',
      }}
    >
      <div
        className="sci-panel"
        style={{
          width: 'min(960px, 96vw)',
          maxHeight: '94vh',
          overflowY: 'auto',
          padding: '14px 20px',
          borderColor: alien.glowColor,
          boxShadow: `0 0 42px ${alien.glowColor}33`,
        }}
      >
        {/* Top Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.18em', color: '#00ff88', fontWeight: 800 }}>
              ALIEN WATCH // HOLOGRAPHIC DNA MATRIX
            </div>
            <div style={{ fontSize: 13, color: '#94a3b8' }}>
              เลือก 1 ใน 10 ร่างเอเลี่ยน • ปุ่ม A/D หรือคลิกวงล้อ • พลังงานนาฬิกา: {Math.round(watchEnergy)}/
              {maxWatchEnergy}
            </div>
          </div>
          <button
            className="sci-btn secondary"
            style={{ padding: '7px 12px', fontSize: 12 }}
            onClick={closeWatchWheel}
          >
            <X size={16} /> ยกเลิก [ESC / Q]
          </button>
        </div>

        {/* Main 2-Column Layout: Left = Radial Watch Dial + 3D Preview | Right = Stats & Abilities */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 22,
            alignItems: 'center',
          }}
        >
          {/* LEFT: Radial Holographic Watch Dial with Live 3D Alien Preview in Center */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                position: 'relative',
                width: 310,
                height: 310,
                borderRadius: '50%',
                border: '2px solid rgba(0, 255, 136, 0.5)',
                background: 'radial-gradient(circle, rgba(0, 255, 136, 0.16), rgba(4, 10, 24, 0.92) 72%)',
                boxShadow: `0 0 36px ${alien.glowColor}44, inset 0 0 28px rgba(0, 255, 136, 0.2)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {/* Center Live 3D Rotating Preview */}
              <div
                style={{
                  width: 174,
                  height: 174,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: `2px solid ${alien.glowColor}`,
                  background: 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.08), rgba(4, 10, 24, 0.96))',
                  boxShadow: `inset 0 0 22px ${alien.glowColor}55`,
                }}
              >
                <Canvas camera={{ position: [0, 1.3, 3.6], fov: 44 }} dpr={[1, 1.5]}>
                  <ambientLight intensity={1.1} />
                  <directionalLight position={[3, 5, 4]} intensity={1.8} />
                  <pointLight position={[-3, 2, 2]} color={alien.glowColor} intensity={5} />
                  <Suspense fallback={null}>
                    <group position={[0, -1.05, 0]} scale={0.85}>
                      <AlienCharacterModel form={selectedId} previewMode />
                    </group>
                  </Suspense>
                </Canvas>
              </div>

              {/* 10 Radial Alien Nodes around Watch Bezel */}
              {ALIEN_IDS.map((id, idx) => {
                const aDef = FORMS[id];
                const angle = (idx / ALIEN_IDS.length) * Math.PI * 2 - Math.PI / 2;
                const radius = 128;
                const x = 155 + Math.cos(angle) * radius;
                const y = 155 + Math.sin(angle) * radius;
                const active = idx === selectedIndex;

                return (
                  <button
                    key={id}
                    onClick={() => selectWatchIndex(idx)}
                    title={`${aDef.code} ${aDef.name} (${aDef.element})`}
                    style={{
                      position: 'absolute',
                      left: x - 24,
                      top: y - 24,
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      border: `2px solid ${active ? '#ffffff' : aDef.glowColor}`,
                      background: active
                        ? `radial-gradient(circle, ${aDef.glowColor}, ${aDef.primaryColor})`
                        : 'rgba(6, 14, 30, 0.92)',
                      color: active ? '#020617' : aDef.glowColor,
                      fontWeight: 900,
                      fontSize: 11,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: active ? `0 0 22px ${aDef.glowColor}` : 'none',
                      transform: active ? 'scale(1.18)' : 'scale(1)',
                      transition: 'all 0.14s ease',
                    }}
                  >
                    <span>{String(idx + 1).padStart(2, '0')}</span>
                    <span style={{ fontSize: 7, letterSpacing: '0.03em' }}>{aDef.name.slice(0, 4)}</span>
                  </button>
                );
              })}
            </div>

            {/* Rotate Controls */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="sci-btn secondary" style={{ padding: '8px 14px' }} onClick={() => rotateWatchIndex(-1)}>
                <ChevronLeft size={18} /> ก่อนหน้า
              </button>
              <button className="sci-btn secondary" style={{ padding: '8px 14px' }} onClick={() => rotateWatchIndex(1)}>
                ถัดไป <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* RIGHT: Detailed Alien Info, Stats, Abilities, Transform CTA */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 99,
                      background: `${alien.glowColor}22`,
                      border: `1px solid ${alien.glowColor}`,
                      color: alien.glowColor,
                    }}
                  >
                    {alien.code} • {alien.element}
                  </span>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>
                    Mastery LV.{m.level} • Skill Rank {m.skillRank}
                  </span>
                </div>
                <h2 style={{ fontSize: 24, fontWeight: 900, color: '#fff', marginTop: 2, letterSpacing: '0.04em' }}>
                  {alien.name}
                </h2>
                <div style={{ fontSize: 11, color: alien.glowColor, fontWeight: 600 }}>{alien.title}</div>
              </div>
            </div>

            <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45 }}>{alien.description}</p>

            {/* Stat Bars */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px 14px',
                padding: 12,
                borderRadius: 10,
                background: 'rgba(4, 10, 24, 0.7)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              {[
                { label: 'HP', val: alien.stats.maxHealth, max: 350 },
                { label: 'SPEED', val: Math.round(alien.stats.speed * 10), max: 160 },
                { label: 'ATTACK', val: alien.stats.attackPower, max: 52 },
                { label: 'DEFENSE', val: alien.stats.defense, max: 38 },
              ].map((s) => (
                <div key={s.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                    <span style={{ color: '#94a3b8', fontWeight: 700 }}>{s.label}</span>
                    <span style={{ color: '#fff', fontWeight: 700 }}>{s.val}</span>
                  </div>
                  <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 4, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, (s.val / s.max) * 100)}%`,
                        height: '100%',
                        background: alien.glowColor,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Abilities List */}
            <div style={{ display: 'grid', gap: 6 }}>
              {[...alien.abilities, alien.ultimate].map((ab) => (
                <div
                  key={ab.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '7px 10px',
                    borderRadius: 8,
                    background: ab.isUltimate ? `${alien.glowColor}18` : 'rgba(15, 23, 42, 0.72)',
                    border: ab.isUltimate ? `1px solid ${alien.glowColor}88` : '1px solid rgba(255,255,255,0.07)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: ab.isUltimate ? alien.glowColor : '#f8fafc' }}>
                      [{ab.key}] {ab.name} {ab.isUltimate && '★ ULTIMATE'}
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>{ab.description}</div>
                  </div>
                  <div style={{ fontSize: 11, color: '#00f5d4', whiteSpace: 'nowrap', fontWeight: 700 }}>
                    DMG {ab.damage}
                  </div>
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
              <button
                className="sci-btn primary"
                style={{ flex: 1, minWidth: 180 }}
                onClick={() => transformTo(selectedId)}
              >
                <Zap size={18} /> แปลงร่างเป็น {alien.name} [ENTER]
              </button>
              {currentForm !== 'human' && (
                <button className="sci-btn secondary" onClick={() => transformTo('human')}>
                  <User size={16} /> คืนร่างมนุษย์
                </button>
              )}
            </div>
            {(alien.stats.canFly || alien.stats.canDoubleJump) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#00f5d4' }}>
                <Sparkles size={13} />
                ความสามารถพิเศษ:{' '}
                {alien.stats.canFly ? 'บินกลางอากาศได้ (กด SPACE ค้าง)' : 'กระโดด 2 จังหวะ (Double Jump)'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
