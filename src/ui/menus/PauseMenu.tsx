import React, { useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  FolderCog,
  Home,
  Package,
  Play,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
  Watch,
} from 'lucide-react';
import { ALIEN_IDS, FORMS } from '../../game/aliens/alienData';
import { GraphicsQuality } from '../../game/core/types';
import { useGameStore } from '../../stores/useGameStore';

type Tab = 'missions' | 'aliens' | 'inventory' | 'settings';

export const PauseMenu: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const missions = useGameStore((s) => s.missions);
  const mastery = useGameStore((s) => s.mastery);
  const alienCores = useGameStore((s) => s.alienCores);
  const watchLevel = useGameStore((s) => s.watchLevel);
  const playerLevel = useGameStore((s) => s.playerLevel);
  const inventory = useGameStore((s) => s.inventory);
  const settings = useGameStore((s) => s.settings);

  const setPhase = useGameStore((s) => s.setPhase);
  const openAssetManager = useGameStore((s) => s.openAssetManager);
  const saveGame = useGameStore((s) => s.saveGame);
  const upgradeAlienSkill = useGameStore((s) => s.upgradeAlienSkill);
  const upgradeWatch = useGameStore((s) => s.upgradeWatch);
  const useInventoryItem = useGameStore((s) => s.useInventoryItem);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const resetSave = useGameStore((s) => s.resetSave);
  const transformTo = useGameStore((s) => s.transformTo);

  const [tab, setTab] = useState<Tab>('missions');

  if (phase !== 'paused') return null;

  const watchUpgradeCost = watchLevel * 3;

  return (
    <div
      className="ui-interactive"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 48,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(3, 8, 22, 0.82)',
        backdropFilter: 'blur(8px)',
        padding: 16,
      }}
    >
      <div
        className="sci-panel"
        style={{
          width: 'min(920px, 95vw)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            padding: '16px 22px',
            borderBottom: '1px solid rgba(0,255,136,0.2)',
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: '#00ff88', fontWeight: 800, letterSpacing: '0.18em' }}>
              SYSTEM PAUSED // LV.{playerLevel} • WATCH MK.{watchLevel} • ◆ {alienCores} CORES
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 900 }}>ALIEN WATCH TERMINAL</h2>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="sci-btn primary" style={{ padding: '8px 16px' }} onClick={() => setPhase('playing')}>
              <Play size={16} /> Resume
            </button>
            <button className="sci-btn" style={{ padding: '8px 14px', borderColor: '#39ff14', color: '#86efac' }} onClick={openAssetManager}>
              <FolderCog size={16} /> Asset Manager
            </button>
            <button className="sci-btn" style={{ padding: '8px 14px' }} onClick={() => saveGame(false)}>
              <Save size={16} /> Save Game
            </button>
            <button className="sci-btn secondary" style={{ padding: '8px 14px' }} onClick={() => setPhase('menu')}>
              <Home size={16} /> Main Menu
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            padding: '10px 22px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            flexWrap: 'wrap',
          }}
        >
          {[
            { id: 'missions' as Tab, label: 'Missions (ภารกิจ)', icon: BookOpen },
            { id: 'aliens' as Tab, label: 'Alien Collection & Upgrades', icon: Watch },
            { id: 'inventory' as Tab, label: 'Inventory (ไอเทม)', icon: Package },
            { id: 'settings' as Tab, label: 'Settings (ตั้งค่า)', icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                className={tab === t.id ? 'sci-btn primary' : 'sci-btn secondary'}
                style={{ padding: '7px 14px', fontSize: 12 }}
                onClick={() => setTab(t.id)}
              >
                <Icon size={15} /> {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div style={{ padding: '18px 22px', overflowY: 'auto', flex: 1 }}>
          {/* MISSIONS TAB */}
          {tab === 'missions' && (
            <div style={{ display: 'grid', gap: 10 }}>
              {missions.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'rgba(6, 14, 30, 0.78)',
                    border: `1px solid ${
                      m.status === 'completed'
                        ? '#22c55e'
                        : m.status === 'active'
                        ? '#00f5d4'
                        : 'rgba(148,163,184,0.2)'
                    }`,
                    opacity: m.status === 'locked' ? 0.55 : 1,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          color: m.status === 'completed' ? '#4ade80' : '#00ff88',
                          letterSpacing: '0.08em',
                        }}
                      >
                        {m.chapterTitle || m.category.toUpperCase()} • {m.status.toUpperCase()}
                      </span>
                      <div style={{ fontSize: 15, fontWeight: 800 }}>{m.title}</div>
                    </div>
                    <div style={{ fontSize: 11, color: '#facc15', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      +{m.xpReward} XP • +{m.coreReward} Cores
                    </div>
                  </div>
                  <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 8px' }}>{m.description}</p>
                  <div style={{ display: 'grid', gap: 3 }}>
                    {m.objectives.map((o) => (
                      <div
                        key={o.id}
                        style={{
                          fontSize: 12,
                          color: o.currentCount >= o.targetCount ? '#4ade80' : '#e2e8f0',
                        }}
                      >
                        {o.currentCount >= o.targetCount ? '✓' : '○'} {o.description} ({o.currentCount}/{o.targetCount})
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ALIEN COLLECTION & UPGRADES TAB */}
          {tab === 'aliens' && (
            <div>
              {/* Watch Upgrade Banner */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  padding: '12px 16px',
                  borderRadius: 10,
                  marginBottom: 14,
                  background: 'linear-gradient(120deg, rgba(0,255,136,0.16), rgba(0,245,212,0.08))',
                  border: '1px solid #00ff88',
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 900, color: '#00ff88' }}>
                    ALIEN WATCH MK.{watchLevel}
                  </div>
                  <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                    อัปเกรดนาฬิกาเพื่อเพิ่มพลังงานสูงสุด +25, เวลาแปลงร่าง +20 วินาที และความเร็วชาร์จ
                  </div>
                </div>
                <button className="sci-btn primary" style={{ padding: '8px 14px', fontSize: 12 }} onClick={upgradeWatch}>
                  <ArrowUpCircle size={16} /> Upgrade Watch ({watchUpgradeCost} Cores)
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                  gap: 10,
                }}
              >
                {ALIEN_IDS.map((id) => {
                  const a = FORMS[id];
                  const m = mastery[id];
                  const cost = m.skillRank * 2;
                  return (
                    <div
                      key={id}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: 'rgba(6, 14, 30, 0.8)',
                        border: `1px solid ${a.glowColor}66`,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 10, fontWeight: 800, color: a.glowColor }}>
                          {a.code} • {a.element}
                        </span>
                        <span style={{ fontSize: 10, color: '#94a3b8' }}>
                          Mastery LV.{m.level} • Rank {m.skillRank}
                        </span>
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 900, marginTop: 2 }}>{a.name}</div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 8 }}>{a.combatStyle}</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="sci-btn"
                          style={{ flex: 1, padding: '6px 8px', fontSize: 11 }}
                          onClick={() => upgradeAlienSkill(id)}
                        >
                          <Sparkles size={13} /> อัปเกรด ({cost} Cores)
                        </button>
                        <button
                          className="sci-btn secondary"
                          style={{ padding: '6px 10px', fontSize: 11 }}
                          onClick={() => transformTo(id)}
                        >
                          แปลงร่าง
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* INVENTORY TAB */}
          {tab === 'inventory' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
              {inventory.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: 'rgba(6, 14, 30, 0.8)',
                    border: `1px solid ${item.color}66`,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 800, color: item.color }}>{item.name}</span>
                      <span style={{ fontWeight: 900 }}>x{item.quantity}</span>
                    </div>
                    <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>{item.description}</p>
                  </div>
                  {item.type === 'consumable' && (
                    <button
                      className="sci-btn primary"
                      disabled={item.quantity <= 0}
                      style={{ padding: '7px 12px', fontSize: 12, opacity: item.quantity <= 0 ? 0.45 : 1 }}
                      onClick={() => useInventoryItem(item.id)}
                    >
                      ใช้งานไอเทม
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* SETTINGS TAB */}
          {tab === 'settings' && (
            <div style={{ display: 'grid', gap: 14, maxWidth: 460 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>ระดับกราฟิก (Graphics Quality)</div>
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
                <span>ความไวกล้อง: {settings.cameraSensitivity.toFixed(1)}x</span>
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
                <span>เสียงรวม (Master): {Math.round(settings.masterVolume * 100)}%</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.masterVolume}
                  onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
                />
              </label>

              <label style={{ display: 'grid', gap: 4, fontSize: 12 }}>
                <span>เพลงประกอบ (Music): {Math.round(settings.musicVolume * 100)}%</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.musicVolume}
                  onChange={(e) => updateSettings({ musicVolume: parseFloat(e.target.value) })}
                />
              </label>

              <label style={{ display: 'grid', gap: 4, fontSize: 12 }}>
                <span>เสียงเอฟเฟกต์ (SFX): {Math.round(settings.sfxVolume * 100)}%</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.sfxVolume}
                  onChange={(e) => updateSettings({ sfxVolume: parseFloat(e.target.value) })}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) => updateSettings({ muted: e.target.checked })}
                />
                ปิดเสียงทั้งหมด (Mute)
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={settings.showControlsHint}
                  onChange={(e) => updateSettings({ showControlsHint: e.target.checked })}
                />
                แสดงแถบแนะนำปุ่มควบคุมบนหน้าจอ
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={settings.invertY}
                  onChange={(e) => updateSettings({ invertY: e.target.checked })}
                />
                กลับแกนตั้งกล้อง (Invert Y)
              </label>

              <button className="sci-btn danger" onClick={resetSave}>
                <RotateCcw size={16} /> ล้างข้อมูลเซฟ (Reset Save)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
