import React, { useEffect, useState } from 'react';
import {
  Crosshair,
  Flame,
  FolderCog,
  Maximize2,
  Pause,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Watch,
  Zap,
} from 'lucide-react';
import { FORMS } from '../../game/aliens/alienData';
import { ZONES } from '../../game/core/constants';
import { runtime } from '../../game/core/runtime';
import { BOSS_META } from '../../game/enemies/enemyData';
import { useGameStore } from '../../stores/useGameStore';
import { inputState } from '../../stores/useInputStore';
import { MiniMap } from './MiniMap';

export const HUD: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const currentForm = useGameStore((s) => s.currentForm);
  const hp = useGameStore((s) => s.hp);
  const maxHp = useGameStore((s) => s.maxHp);
  const watchEnergy = useGameStore((s) => s.watchEnergy);
  const maxWatchEnergy = useGameStore((s) => s.maxWatchEnergy);
  const formTimeLeft = useGameStore((s) => s.formTimeLeft);
  const maxFormTime = useGameStore((s) => s.maxFormTime);
  const playerLevel = useGameStore((s) => s.playerLevel);
  const experience = useGameStore((s) => s.experience);
  const alienCores = useGameStore((s) => s.alienCores);
  const cooldowns = useGameStore((s) => s.cooldowns);
  const missions = useGameStore((s) => s.missions);
  const activeBossId = useGameStore((s) => s.activeBossId);
  const enemies = useGameStore((s) => s.enemies);
  const zoneBanner = useGameStore((s) => s.zoneBanner);
  const transformBanner = useGameStore((s) => s.transformBanner);
  const bossIntroBanner = useGameStore((s) => s.bossIntroBanner);
  const currentZone = useGameStore((s) => s.currentZone);
  const nearbyInteract = useGameStore((s) => s.nearbyInteract);
  const toasts = useGameStore((s) => s.toasts);
  const comboCount = useGameStore((s) => s.comboCount);
  const lockedTargetName = useGameStore((s) => s.lockedTargetName);
  const lockedTargetHpPct = useGameStore((s) => s.lockedTargetHpPct);
  const settings = useGameStore((s) => s.settings);

  const openWatchWheel = useGameStore((s) => s.openWatchWheel);
  const openAssetManager = useGameStore((s) => s.openAssetManager);
  const setPhase = useGameStore((s) => s.setPhase);
  const updateSettings = useGameStore((s) => s.updateSettings);

  // Smooth cooldown ticker (10Hz) for skill icons
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [phase]);

  if (phase !== 'playing') return null;

  const formDef = FORMS[currentForm];
  const hpPct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  const energyPct = Math.max(0, Math.min(100, (watchEnergy / Math.max(1, maxWatchEnergy)) * 100));
  const xpNeeded = playerLevel * 180;
  const xpPct = Math.min(100, (experience / xpNeeded) * 100);
  const formTimePct = currentForm !== 'human' ? Math.max(0, (formTimeLeft / Math.max(1, maxFormTime)) * 100) : 100;

  const activeMainMission = missions.find((m) => m.status === 'active' && (m.category === 'main' || m.category === 'boss'));
  const activeBossEnemy = activeBossId ? enemies.find((e) => e.bossId === activeBossId && e.alive) : null;
  const activeBossMeta = activeBossId ? BOSS_META[activeBossId] : null;
  const zoneMeta = ZONES[currentZone];

  const allSkills = [...formDef.abilities, formDef.ultimate];

  const triggerSkillKey = (idx: number) => {
    if (idx === 0) inputState.attackPressed = true;
    if (idx === 1) inputState.skill1Pressed = true;
    if (idx === 2) inputState.skill2Pressed = true;
    if (idx === 3) inputState.ultimatePressed = true;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 20 }}>
      {/* ==================== TOP LEFT: PLAYER STATUS & ALIEN WATCH ==================== */}
      <div
        className="sci-panel ui-interactive"
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          width: 'min(300px, 46vw)',
          padding: '11px 14px',
          pointerEvents: 'auto',
          borderColor: `${formDef.glowColor}88`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  padding: '1px 7px',
                  borderRadius: 99,
                  background: `${formDef.glowColor}25`,
                  color: formDef.glowColor,
                  border: `1px solid ${formDef.glowColor}88`,
                }}
              >
                LV.{playerLevel} • {formDef.element}
              </span>
              <span style={{ fontSize: 11, color: '#00ff88', fontWeight: 700 }}>◆ {alienCores} Cores</span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: '0.04em', marginTop: 2 }}>
              {formDef.name}
            </div>
          </div>

          {/* ALIEN WATCH INDICATOR BUTTON */}
          <button
            onClick={openWatchWheel}
            title="เปิด Alien Watch (Q)"
            style={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              border: '2px solid #00ff88',
              background: 'radial-gradient(circle, rgba(0,255,136,0.35), rgba(4,12,28,0.95))',
              color: '#00ff88',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'pulseGlow 2.4s infinite',
              flexShrink: 0,
            }}
          >
            <Watch size={19} />
            <span style={{ fontSize: 9, fontWeight: 900 }}>[Q]</span>
          </button>
        </div>

        {/* Health Bar */}
        <div style={{ marginTop: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
            <span style={{ color: '#cbd5e1', fontWeight: 700 }}>HP</span>
            <span style={{ fontWeight: 800 }}>
              {Math.ceil(hp)} / {maxHp}
            </span>
          </div>
          <div style={{ height: 9, background: 'rgba(0,0,0,0.65)', borderRadius: 5, overflow: 'hidden' }}>
            <div
              style={{
                width: `${hpPct}%`,
                height: '100%',
                background: hpPct < 28 ? '#ef4444' : 'linear-gradient(90deg, #16a34a, #4ade80)',
                transition: 'width 0.14s ease-out',
              }}
            />
          </div>
        </div>

        {/* Watch Energy Bar */}
        <div style={{ marginTop: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
            <span style={{ color: '#00ff88', fontWeight: 700 }}>WATCH ENERGY</span>
            <span style={{ fontWeight: 800, color: '#00f5d4' }}>
              {Math.round(watchEnergy)} / {maxWatchEnergy}
            </span>
          </div>
          <div style={{ height: 7, background: 'rgba(0,0,0,0.65)', borderRadius: 5, overflow: 'hidden' }}>
            <div
              style={{
                width: `${energyPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #00c4a7, #00ff88)',
                transition: 'width 0.12s linear',
              }}
            />
          </div>
        </div>

        {/* Alien Form Remaining Timer */}
        {currentForm !== 'human' && (
          <div style={{ marginTop: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: formDef.glowColor }}>
              <span>FORM DURATION</span>
              <span>{Math.ceil(formTimeLeft)}s</span>
            </div>
            <div style={{ height: 4, background: 'rgba(255,255,255,0.12)', borderRadius: 4, overflow: 'hidden', marginTop: 2 }}>
              <div style={{ width: `${formTimePct}%`, height: '100%', background: formDef.glowColor }} />
            </div>
          </div>
        )}

        {/* XP Bar */}
        <div style={{ marginTop: 6, height: 3, background: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{ width: `${xpPct}%`, height: '100%', background: '#facc15' }} />
        </div>
      </div>

      {/* ==================== TOP CENTER: BOSS HEALTH BAR & BANNERS ==================== */}
      {activeBossEnemy && activeBossMeta && (
        <div
          className="sci-panel"
          style={{
            position: 'absolute',
            top: 14,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(480px, 60vw)',
            padding: '10px 16px',
            borderColor: activeBossMeta.color,
            boxShadow: `0 0 28px ${activeBossMeta.color}55`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
            <span style={{ fontSize: 15, fontWeight: 900, color: activeBossMeta.glowColor, letterSpacing: '0.08em' }}>
              ☠ {activeBossMeta.name} {(activeBossEnemy.phase ?? 1) >= 2 && '— PHASE II'}
            </span>
            <span style={{ fontSize: 12, fontWeight: 800 }}>
              {Math.ceil(activeBossEnemy.hp)} / {activeBossEnemy.maxHp}
            </span>
          </div>
          <div style={{ height: 11, background: 'rgba(0,0,0,0.75)', borderRadius: 6, overflow: 'hidden' }}>
            <div
              style={{
                width: `${(activeBossEnemy.hp / activeBossEnemy.maxHp) * 100}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${activeBossMeta.color}, ${activeBossMeta.glowColor})`,
                transition: 'width 0.14s ease-out',
              }}
            />
          </div>
        </div>
      )}

      {/* Boss Intro Banner */}
      {bossIntroBanner && (
        <div
          style={{
            position: 'absolute',
            top: 86,
            left: '50%',
            transform: 'translateX(-50%)',
            textAlign: 'center',
            padding: '10px 28px',
            borderRadius: 12,
            background: 'rgba(10, 4, 18, 0.9)',
            border: `2px solid ${bossIntroBanner.color}`,
            boxShadow: `0 0 36px ${bossIntroBanner.color}88`,
            animation: 'slideDownFade 0.25s ease-out',
          }}
        >
          <div style={{ fontSize: 11, letterSpacing: '0.26em', color: '#facc15', fontWeight: 800 }}>
            WARNING // BOSS ENCOUNTER
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, color: '#fff', letterSpacing: '0.08em' }}>
            {bossIntroBanner.name}
          </div>
          <div style={{ fontSize: 12, color: '#cbd5e1' }}>{bossIntroBanner.title}</div>
        </div>
      )}

      {/* Transformation Reveal Banner */}
      {transformBanner && !bossIntroBanner && (
        <div
          style={{
            position: 'absolute',
            top: activeBossEnemy ? 84 : 26,
            left: '50%',
            transform: 'translateX(-50%)',
            textAlign: 'center',
            padding: '9px 28px',
            borderRadius: 12,
            background: 'rgba(4, 12, 28, 0.88)',
            border: `2px solid ${transformBanner.color}`,
            boxShadow: `0 0 34px ${transformBanner.color}77`,
            animation: 'slideDownFade 0.22s ease-out',
          }}
        >
          <div style={{ fontSize: 10, letterSpacing: '0.24em', color: transformBanner.color, fontWeight: 800 }}>
            TRANSFORMATION COMPLETE • {transformBanner.element}
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: '0.08em' }}>{transformBanner.name}</div>
          <div style={{ fontSize: 11, color: '#cbd5e1' }}>{transformBanner.title}</div>
        </div>
      )}

      {/* Zone Discovery Banner */}
      {zoneBanner && !transformBanner && !bossIntroBanner && (
        <div
          style={{
            position: 'absolute',
            top: activeBossEnemy ? 84 : 26,
            left: '50%',
            transform: 'translateX(-50%)',
            textAlign: 'center',
            padding: '8px 24px',
            borderRadius: 10,
            background: 'rgba(4, 12, 28, 0.8)',
            borderBottom: `2px solid ${zoneBanner.color}`,
            animation: 'slideDownFade 0.25s ease-out',
          }}
        >
          <div style={{ fontSize: 10, letterSpacing: '0.2em', color: zoneBanner.color, fontWeight: 800 }}>
            NOVA FRONTIER // {zoneBanner.thaiName}
          </div>
          <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: '0.08em' }}>{zoneBanner.name}</div>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>{zoneBanner.subtitle}</div>
        </div>
      )}

      {/* ==================== TOP RIGHT: MINIMAP, MISSION TRACKER & QUICK TOOLS ==================== */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          right: 14,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          {/* Quick Utility Buttons */}
          <div className="ui-interactive" style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
            <button
              className="sci-panel"
              title="Developer Asset Manager (M)"
              onClick={openAssetManager}
              style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#39ff14' }}
            >
              <FolderCog size={16} />
            </button>
            <button
              className="sci-panel"
              title="เปิด/ปิดเสียง"
              onClick={() => updateSettings({ muted: !settings.muted })}
              style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#e2e8f0' }}
            >
              {settings.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button
              className="sci-panel"
              title="เต็มหน้าจอ"
              onClick={toggleFullscreen}
              style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#e2e8f0' }}
            >
              <Maximize2 size={16} />
            </button>
            <button
              className="sci-panel"
              title="เมนูหยุดเกม (ESC)"
              onClick={() => setPhase('paused')}
              style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00ff88' }}
            >
              <Pause size={16} />
            </button>
          </div>

          <MiniMap />
        </div>

        {/* Zone & Active Mission Objective Card */}
        <div
          className="sci-panel"
          style={{
            marginTop: 12,
            width: 'min(265px, 42vw)',
            padding: '10px 12px',
            borderColor: 'rgba(0, 245, 212, 0.35)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: zoneMeta.color, fontWeight: 800 }}>
            <span>ZONE: {zoneMeta.name}</span>
          </div>
          {activeMainMission ? (
            <div style={{ marginTop: 5 }}>
              <div style={{ fontSize: 10, color: '#00ff88', fontWeight: 800, letterSpacing: '0.06em' }}>
                {activeMainMission.chapterTitle || 'ACTIVE MISSION'}
              </div>
              <div style={{ fontSize: 13, fontWeight: 800, marginTop: 2 }}>{activeMainMission.title}</div>
              <div style={{ display: 'grid', gap: 3, marginTop: 5 }}>
                {activeMainMission.objectives.map((o) => {
                  const done = o.currentCount >= o.targetCount;
                  return (
                    <div
                      key={o.id}
                      style={{
                        fontSize: 11,
                        color: done ? '#4ade80' : '#cbd5e1',
                        textDecoration: done ? 'line-through' : 'none',
                      }}
                    >
                      {done ? '✓' : '▸'} {o.description} ({o.currentCount}/{o.targetCount})
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: '#4ade80', marginTop: 4, fontWeight: 700 }}>
              ✓ ภารกิจหลักทั้งหมดสำเร็จแล้ว! สำรวจ Nova Frontier ต่อได้อย่างอิสระ
            </div>
          )}
        </div>

        {/* Toast Notifications */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 'min(280px, 44vw)' }}>
          {toasts.map((t) => (
            <div
              key={t.id}
              className="sci-panel"
              style={{
                padding: '8px 12px',
                borderLeft: `4px solid ${t.color || '#00ff88'}`,
                background: 'rgba(5, 13, 30, 0.9)',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: t.color || '#00ff88' }}>{t.title}</div>
              {t.subtitle && <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 1 }}>{t.subtitle}</div>}
            </div>
          ))}
        </div>
      </div>

      {/* ==================== LOCK-ON TARGET & COMBO ==================== */}
      {lockedTargetName && (
        <div
          className="sci-panel"
          style={{
            position: 'absolute',
            left: 14,
            top: 196,
            padding: '6px 12px',
            borderColor: '#facc15',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Crosshair size={15} color="#facc15" />
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#facc15' }}>LOCK: {lockedTargetName}</div>
            <div style={{ width: 110, height: 5, background: 'rgba(0,0,0,0.6)', borderRadius: 3, overflow: 'hidden', marginTop: 2 }}>
              <div style={{ width: `${lockedTargetHpPct * 100}%`, height: '100%', background: '#ef4444' }} />
            </div>
          </div>
        </div>
      )}

      {comboCount > 1 && (
        <div
          style={{
            position: 'absolute',
            left: 24,
            bottom: 130,
            fontSize: 24,
            fontWeight: 900,
            color: formDef.glowColor,
            textShadow: `0 0 18px ${formDef.glowColor}`,
          }}
        >
          {comboCount}x COMBO!
        </div>
      )}

      {/* ==================== INTERACT PROMPT ==================== */}
      {nearbyInteract && (
        <div
          className="sci-panel"
          style={{
            position: 'absolute',
            bottom: 118,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 18px',
            borderColor: '#00ff88',
            fontSize: 13,
            fontWeight: 800,
            color: '#00ff88',
            boxShadow: '0 0 22px rgba(0,255,136,0.35)',
          }}
        >
          {nearbyInteract.label}
        </div>
      )}

      {/* ==================== BOTTOM CENTER: SKILL HOTBAR ==================== */}
      <div
        className="ui-interactive"
        style={{
          position: 'absolute',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          pointerEvents: 'auto',
        }}
      >
        <div style={{ display: 'flex', gap: 10 }}>
          {allSkills.map((ab, idx) => {
            const readyAt = cooldowns[ab.id] || 0;
            const remSec = Math.max(0, (readyAt - now) / 1000);
            const onCd = remSec > 0.05;
            const Icon = idx === 0 ? Flame : idx === 1 ? Zap : idx === 2 ? Shield : Sparkles;

            return (
              <button
                key={ab.id}
                onClick={() => triggerSkillKey(idx)}
                title={`${ab.name}: ${ab.description}`}
                style={{
                  position: 'relative',
                  width: 68,
                  height: 68,
                  borderRadius: 12,
                  border: `2px solid ${onCd ? 'rgba(148,163,184,0.35)' : ab.color}`,
                  background: ab.isUltimate
                    ? `linear-gradient(145deg, ${ab.color}33, rgba(6, 12, 28, 0.92))`
                    : 'rgba(6, 14, 32, 0.88)',
                  color: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  overflow: 'hidden',
                  boxShadow: onCd ? 'none' : `0 0 14px ${ab.color}44`,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: 3,
                    left: 5,
                    fontSize: 9,
                    fontWeight: 900,
                    color: ab.color,
                  }}
                >
                  {ab.key}
                </span>
                <Icon size={20} color={onCd ? '#64748b' : ab.color} />
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    maxWidth: 62,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    color: onCd ? '#64748b' : '#e2e8f0',
                  }}
                >
                  {ab.name.split(' ')[0]}
                </span>
                {onCd && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(2, 6, 18, 0.72)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 16,
                      fontWeight: 900,
                      color: '#fff',
                    }}
                  >
                    {remSec.toFixed(1)}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Subtle Desktop Controls Hint */}
        {settings.showControlsHint && (
          <div
            style={{
              fontSize: 11,
              color: '#94a3b8',
              background: 'rgba(4, 10, 24, 0.76)',
              padding: '4px 12px',
              borderRadius: 99,
              border: '1px solid rgba(255,255,255,0.08)',
              whiteSpace: 'nowrap',
            }}
          >
            WASD เดิน • SHIFT วิ่ง • SPACE กระโดด{formDef.stats.canFly ? '/บิน' : ''} • Q Classic Omnitrix • F/1/2/R สกิล • M Asset Manager • TAB ล็อคเป้า
          </div>
        )}
      </div>

      {/* Active Classic Power Status Indicators (XLR8 Slow-Mo / Wildmutt Tracking / Ghostfreak Intangible / Ripjaws Aquatic) */}
      <div
        style={{
          position: 'absolute',
          left: 14,
          bottom: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
        }}
      >
        {performance.now() < runtime.slowMoUntil && (
          <div className="sci-panel" style={{ padding: '4px 10px', borderColor: '#38bdf8', color: '#38bdf8', fontSize: 11, fontWeight: 900 }}>
            ⚡ XLR8 SLOW-MOTION ACTIVE
          </div>
        )}
        {performance.now() < runtime.trackingUntil && (
          <div className="sci-panel" style={{ padding: '4px 10px', borderColor: '#f97316', color: '#fdba74', fontSize: 11, fontWeight: 900 }}>
            🐾 WILDMUTT SENSORY TRACKING (+25% DMG)
          </div>
        )}
        {performance.now() < runtime.playerIntangibleUntil && (
          <div className="sci-panel" style={{ padding: '4px 10px', borderColor: '#c084fc', color: '#e879f9', fontSize: 11, fontWeight: 900 }}>
            👻 GHOSTFREAK INTANGIBLE & INVISIBLE
          </div>
        )}
        {currentForm === 'ripjaws' && runtime.playerInWater && (
          <div className="sci-panel" style={{ padding: '4px 10px', borderColor: '#22d3ee', color: '#67e8f9', fontSize: 11, fontWeight: 900 }}>
            🌊 RIPJAWS AQUATIC BOOST (SPEED + REGEN)
          </div>
        )}
      </div>
    </div>
  );
};
