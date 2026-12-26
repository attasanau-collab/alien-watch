import React, { useState } from 'react';
import { Award, FolderCog, Play, RotateCcw, Settings, Sparkles, Watch, X } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { GraphicsQuality } from '../../game/core/types';

export const MainMenu: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const hasSave = useGameStore((s) => s.hasSave);
  const settings = useGameStore((s) => s.settings);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const continueGame = useGameStore((s) => s.continueGame);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const resetSave = useGameStore((s) => s.resetSave);
  const openAssetManager = useGameStore((s) => s.openAssetManager);

  const [subModal, setSubModal] = useState<'none' | 'settings' | 'credits'>('none');

  if (phase !== 'menu') return null;

  return (
    <div
      className="ui-interactive"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '32px clamp(20px, 5vw, 64px)',
        background:
          'linear-gradient(95deg, rgba(3, 8, 22, 0.9) 0%, rgba(3, 8, 22, 0.52) 52%, rgba(3, 8, 22, 0.25) 100%)',
      }}
    >
      {/* Top Badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: '50%',
            border: '2px solid #00ff88',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#00ff88',
            boxShadow: '0 0 18px rgba(0, 255, 136, 0.5)',
          }}
        >
          <Watch size={20} />
        </div>
        <div>
          <div style={{ fontSize: 11, letterSpacing: '0.24em', color: '#39ff14', fontWeight: 800 }}>
            BEN 10 CLASSIC — OMNITRIX TRANSFORMATION SYSTEM
          </div>
          <div style={{ fontSize: 12, color: '#94a3b8' }}>
            10 ORIGINAL CLASSIC ALIENS • DYNAMIC GLB/GLTF LOADER • 5 ZONES • 3 BOSSES
          </div>
        </div>
      </div>

      {/* Main Hero Title + Menu Buttons */}
      <div style={{ maxWidth: 540 }}>
        <h1
          style={{
            fontSize: 'clamp(40px, 6.2vw, 72px)',
            fontWeight: 900,
            lineHeight: 0.98,
            letterSpacing: '0.03em',
            background: 'linear-gradient(120deg, #ffffff 10%, #00ff88 60%, #00f5d4 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 0 24px rgba(0, 255, 136, 0.35))',
          }}
        >
          ALIEN WATCH
        </h1>
        <div
          style={{
            fontSize: 'clamp(16px, 2.2vw, 24px)',
            fontWeight: 800,
            letterSpacing: '0.32em',
            color: '#00f5d4',
            marginTop: 6,
            marginBottom: 16,
          }}
        >
          A W A K E N I N G
        </div>
        <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.65, marginBottom: 24 }}>
          รับบท <strong>Ben Tennyson</strong> ผู้ครอบครอง Classic Omnitrix พร้อมเอเลี่ยนต้นฉบับทั้ง 10 ตัว
          (Heatblast, Wildmutt, Diamondhead, XLR8, Grey Matter, Four Arms, Stinkfly, Ripjaws, Upgrade, Ghostfreak)
          รองรับการนำเข้าโมเดล 3D GLB/GLTF และ Animation ของคุณเองได้ทันที
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 340 }}>
          {hasSave && (
            <button className="sci-btn primary" onClick={continueGame}>
              <Play size={18} /> Continue Game (เล่นต่อ)
            </button>
          )}
          <button
            className={hasSave ? 'sci-btn' : 'sci-btn primary'}
            onClick={startNewGame}
          >
            <Sparkles size={18} /> New Game (เริ่มเกมใหม่)
          </button>
          <button
            className="sci-btn"
            style={{ borderColor: '#39ff14', color: '#86efac' }}
            onClick={openAssetManager}
          >
            <FolderCog size={17} /> Developer Asset Manager (ตรวจโมเดล GLB)
          </button>
          <button className="sci-btn secondary" onClick={() => setSubModal('settings')}>
            <Settings size={17} /> Settings (ตั้งค่า)
          </button>
          <button className="sci-btn secondary" onClick={() => setSubModal('credits')}>
            <Award size={17} /> Credits (ผู้พัฒนา)
          </button>
        </div>
      </div>

      {/* Bottom Controls Preview */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, color: '#94a3b8' }}>
        <span>[WASD] เคลื่อนที่</span>
        <span>[SPACE] กระโดด / บิน</span>
        <span>[Q] เปิด Alien Watch (10 ร่าง)</span>
        <span>[F / 1 / 2 / R] โจมตี & สกิล</span>
        <span>[E] พูดคุย NPC</span>
        <span>รองรับ Desktop & Mobile Touch</span>
      </div>

      {/* Settings Sub-Modal */}
      {subModal === 'settings' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 18, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
            padding: 16,
          }}
          onClick={() => setSubModal('none')}
        >
          <div
            className="sci-panel"
            style={{ width: 'min(480px, 94vw)', padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: 20, fontWeight: 900, color: '#00ff88' }}>SETTINGS</h2>
              <button className="sci-btn secondary" style={{ padding: 6 }} onClick={() => setSubModal('none')}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              <div>
                <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 6, fontWeight: 700 }}>
                  ระดับกราฟิก (Graphics Quality)
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {(['LOW', 'MEDIUM', 'HIGH'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      className={settings.graphicsQuality === q ? 'sci-btn primary' : 'sci-btn secondary'}
                      style={{ flex: 1, padding: '8px 10px', fontSize: 12 }}
                      onClick={() => updateSettings({ graphicsQuality: q })}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <label style={{ display: 'grid', gap: 4, fontSize: 12 }}>
                <span>ความไวกล้อง (Camera Sensitivity): {settings.cameraSensitivity.toFixed(1)}x</span>
                <input
                  type="range"
                  min="0.4"
                  max="2.2"
                  step="0.1"
                  value={settings.cameraSensitivity}
                  onChange={(e) => updateSettings({ cameraSensitivity: parseFloat(e.target.value) })}
                />
              </label>

              <label style={{ display: 'grid', gap: 4, fontSize: 12 }}>
                <span>ระดับเสียงรวม (Master Volume): {Math.round(settings.masterVolume * 100)}%</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.masterVolume}
                  onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) => updateSettings({ muted: e.target.checked })}
                />
                ปิดเสียงทั้งหมด (Mute Audio)
              </label>

              {hasSave && (
                <button className="sci-btn danger" onClick={resetSave} style={{ marginTop: 6 }}>
                  <RotateCcw size={16} /> ล้างข้อมูลเซฟ (Reset Save)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Credits Sub-Modal */}
      {subModal === 'credits' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 18, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
            padding: 16,
          }}
          onClick={() => setSubModal('none')}
        >
          <div
            className="sci-panel"
            style={{ width: 'min(480px, 94vw)', padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 20, fontWeight: 900, color: '#00ff88' }}>CREDITS</h2>
              <button className="sci-btn secondary" style={{ padding: 6 }} onClick={() => setSubModal('none')}>
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.7 }}>
              <strong>ALIEN WATCH: AWAKENING</strong> เป็นเกมผจญภัยแอ็กชันแปลงร่าง 3D ต้นฉบับเต็มรูปแบบ
              สร้างด้วย React, TypeScript, Vite, Three.js, React Three Fiber, Drei, Rapier Physics, Zustand และ Web Audio API
            </p>
            <div style={{ marginTop: 14, fontSize: 12, color: '#94a3b8', lineHeight: 1.7 }}>
              • 10 Original Procedural 3D Alien Forms & Transformation FX<br />
              • 5 Interconnected Zones in Nova Frontier Open World<br />
              • 3 Multi-Phase Boss Battles & 5 Story Chapters<br />
              • 100% Original Synthesized Audio & LocalStorage Save System
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
