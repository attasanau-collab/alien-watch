import React, { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  AlertTriangle,
  CheckCircle2,
  FolderOpen,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sliders,
  X,
  XCircle,
} from 'lucide-react';
import { ALIEN_IDS, FORMS } from '../../game/aliens/alienData';
import { AlienCharacterModel } from '../../game/aliens/AlienModels';
import { alienModelLoader } from '../../game/assets/AlienModelLoader';
import { AlienId, AnimationStateKey, AssetLoadStatus } from '../../game/core/types';
import { useGameStore } from '../../stores/useGameStore';

const ANIM_KEYS: AnimationStateKey[] = [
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

function statusColor(status: AssetLoadStatus) {
  switch (status) {
    case 'LOADED':
      return '#22c55e';
    case 'MISSING':
      return '#f59e0b';
    case 'LOADING':
      return '#38bdf8';
    case 'ERROR':
      return '#ef4444';
    default:
      return '#94a3b8';
  }
}

/**
 * Developer Asset Manager & Validation Tool (In-Game).
 * Inspect all 10 Ben 10 Classic GLB/GLTF alien models, loading status, missing files,
 * animation clips, textures, live 3D preview, scale/position/rotation configuration,
 * and custom animation mapping — without restarting the game!
 */
export const AssetManagerModal: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const closeAssetManager = useGameStore((s) => s.closeAssetManager);
  const transformTo = useGameStore((s) => s.transformTo);

  const [selectedId, setSelectedId] = useState<AlienId>('heatblast');
  const [, setTick] = useState(0);
  const [validatingAll, setValidatingAll] = useState(false);

  useEffect(() => {
    if (phase !== 'asset_manager') return;
    const unsub = alienModelLoader.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, [phase]);

  if (phase !== 'asset_manager') return null;

  const allDiag = alienModelLoader.getAllDiagnostics();
  const loadedCount = allDiag.filter((d) => d.status === 'LOADED').length;
  const missingCount = allDiag.filter((d) => d.status === 'MISSING').length;
  const errorCount = allDiag.filter((d) => d.status === 'ERROR').length;

  const diag = alienModelLoader.getDiagnostics(selectedId);
  const cfg = alienModelLoader.getEffectiveConfig(selectedId);
  const alien = FORMS[selectedId];

  const handleValidateAll = async () => {
    setValidatingAll(true);
    await alienModelLoader.validateAllAssets(true);
    setValidatingAll(false);
  };

  const handleReloadOne = async () => {
    await alienModelLoader.loadAlienModel(selectedId, true);
  };

  const updateOffset = (axis: 0 | 1 | 2, val: number) => {
    const next: [number, number, number] = [...cfg.positionOffset];
    next[axis] = val;
    alienModelLoader.updateOverride(selectedId, { positionOffset: next });
  };

  const updateRotY = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    alienModelLoader.updateOverride(selectedId, {
      rotationOffset: [cfg.rotationOffset[0], rad, cfg.rotationOffset[2]],
    });
  };

  return (
    <div
      className="ui-interactive"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 62,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(2, 6, 16, 0.9)',
        backdropFilter: 'blur(10px)',
        padding: 16,
      }}
    >
      <div
        className="sci-panel"
        style={{
          width: 'min(1120px, 96vw)',
          height: 'min(88vh, 760px)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderColor: '#39ff14',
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
            padding: '14px 20px',
            borderBottom: '1px solid rgba(57,255,20,0.22)',
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: '#39ff14', fontWeight: 900, letterSpacing: '0.18em' }}>
              DEVELOPER ASSET VALIDATION TOOL // BEN 10 CLASSIC GLB/GLTF PIPELINE
            </div>
            <div style={{ display: 'flex', gap: 12, fontSize: 12, marginTop: 3, flexWrap: 'wrap' }}>
              <span style={{ color: '#4ade80', fontWeight: 800 }}>LOADED: {loadedCount}/10</span>
              <span style={{ color: '#fbbf24', fontWeight: 800 }}>MISSING: {missingCount}/10</span>
              {errorCount > 0 && <span style={{ color: '#f87171', fontWeight: 800 }}>ERROR: {errorCount}</span>}
              <span style={{ color: '#94a3b8' }}>โฟลเดอร์หลัก: public/assets/aliens/&lt;alien&gt;/model.glb</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="sci-btn primary"
              style={{ padding: '7px 14px', fontSize: 12 }}
              onClick={handleValidateAll}
              disabled={validatingAll}
            >
              <RefreshCw size={14} /> {validatingAll ? 'กำลังตรวจสอบ...' : 'Validate All Assets'}
            </button>
            <button
              className="sci-btn secondary"
              style={{ padding: '7px 12px', fontSize: 12 }}
              onClick={closeAssetManager}
            >
              <X size={16} /> ปิด [ESC / M]
            </button>
          </div>
        </div>

        {/* Split Body */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(240px, 280px) 1fr',
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          {/* LEFT: 10 Classic Aliens Asset Status List */}
          <div
            style={{
              borderRight: '1px solid rgba(255,255,255,0.08)',
              overflowY: 'auto',
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {ALIEN_IDS.map((id) => {
              const d = alienModelLoader.getDiagnostics(id);
              const def = FORMS[id];
              const active = id === selectedId;
              const col = statusColor(d.status);

              return (
                <button
                  key={id}
                  onClick={() => setSelectedId(id)}
                  style={{
                    textAlign: 'left',
                    padding: '9px 11px',
                    borderRadius: 9,
                    border: `1px solid ${active ? '#39ff14' : 'rgba(255,255,255,0.08)'}`,
                    background: active ? 'rgba(57,255,20,0.14)' : 'rgba(8, 15, 30, 0.72)',
                    color: '#f8fafc',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800 }}>
                      {def.code}. {def.name}
                    </div>
                    <div style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>
                      aliens/{id}/model.glb
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 900,
                      padding: '2px 7px',
                      borderRadius: 99,
                      color: col,
                      border: `1px solid ${col}`,
                      background: `${col}1a`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {d.status}
                  </span>
                </button>
              );
            })}
          </div>

          {/* RIGHT: Detailed Inspector + Live 3D Preview + Scale/Offset/Animation Mapping */}
          <div style={{ overflowY: 'auto', padding: 18, display: 'grid', gap: 14, alignContent: 'start' }}>
            {/* Top Inspector Card */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 14,
              }}
            >
              {/* Live 3D Model Preview */}
              <div
                style={{
                  height: 230,
                  borderRadius: 12,
                  border: `1px solid ${statusColor(diag.status)}`,
                  background: 'radial-gradient(circle at 50% 40%, rgba(57,255,20,0.12), #050b16)',
                  overflow: 'hidden',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {diag.status === 'LOADED' ? (
                  <Canvas camera={{ position: [0, 1.35, 3.8], fov: 44 }} dpr={[1, 1.5]}>
                    <ambientLight intensity={1.2} />
                    <directionalLight position={[4, 6, 5]} intensity={1.9} />
                    <gridHelper args={[6, 12, '#39ff14', '#1e293b']} position={[0, -0.9, 0]} />
                    <Suspense fallback={null}>
                      <group position={[0, -0.9, 0]}>
                        <AlienCharacterModel form={selectedId} previewMode />
                      </group>
                    </Suspense>
                  </Canvas>
                ) : (
                  <div style={{ textAlign: 'center', padding: 18 }}>
                    {diag.status === 'LOADING' ? (
                      <Loader2 size={36} color="#38bdf8" />
                    ) : diag.status === 'ERROR' ? (
                      <XCircle size={36} color="#ef4444" />
                    ) : (
                      <AlertTriangle size={36} color="#f59e0b" />
                    )}
                    <div style={{ fontSize: 14, fontWeight: 900, marginTop: 8, color: statusColor(diag.status) }}>
                      {diag.status === 'MISSING'
                        ? 'MISSING ASSET'
                        : diag.status === 'ERROR'
                        ? 'LOAD ERROR'
                        : 'LOADING...'}
                    </div>
                    <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4, fontFamily: 'monospace' }}>
                      public{diag.modelPath}
                    </div>
                    {diag.errorMessage && (
                      <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>{diag.errorMessage}</div>
                    )}
                  </div>
                )}
              </div>

              {/* Diagnostics Metadata */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: 'rgba(6, 12, 26, 0.85)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: 20, fontWeight: 900 }}>{alien.name}</h3>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 900,
                        color: statusColor(diag.status),
                      }}
                    >
                      {diag.status === 'LOADED' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                      {diag.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 8 }}>
                    {alien.species} • Expected: <code style={{ color: '#39ff14' }}>public{diag.modelPath}</code>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 11 }}>
                    <div>Meshes: <strong>{diag.meshCount}</strong></div>
                    <div>SkinnedMesh: <strong>{diag.skinnedMeshCount}</strong></div>
                    <div>Materials: <strong>{diag.materialCount}</strong></div>
                    <div>
                      Textures: <strong>{diag.textureCount} ({diag.textureStatus})</strong>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      Animation Clips:{' '}
                      <strong style={{ color: diag.animationClips.length > 0 ? '#4ade80' : '#f59e0b' }}>
                        {diag.animationClips.length > 0
                          ? diag.animationClips.join(', ')
                          : diag.status === 'LOADED'
                          ? 'Missing Animation (0 clips embedded)'
                          : '—'}
                      </strong>
                    </div>
                    {diag.missingFiles.length > 0 && (
                      <div style={{ gridColumn: '1 / -1', color: '#fbbf24' }}>
                        <FolderOpen size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        Missing File: <code>public{diag.missingFiles[0]}</code> (รองรับทั้ง .glb และ .gltf)
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="sci-btn primary" style={{ padding: '7px 12px', fontSize: 11 }} onClick={handleReloadOne}>
                    <RefreshCw size={13} /> Reload Model
                  </button>
                  <button
                    className="sci-btn secondary"
                    style={{ padding: '7px 12px', fontSize: 11 }}
                    onClick={() => {
                      transformTo(selectedId);
                    }}
                  >
                    ทดสอบแปลงร่างในเกม
                  </button>
                </div>
              </div>
            </div>

            {/* Scale, Position Offset & Rotation Configuration */}
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'rgba(6, 12, 26, 0.85)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 800, color: '#39ff14' }}>
                  <Sliders size={15} /> Scale, Position Offset & Rotation Config (บันทึกอัตโนมัติ)
                </div>
                <button
                  className="sci-btn secondary"
                  style={{ padding: '4px 10px', fontSize: 11 }}
                  onClick={() => alienModelLoader.resetOverride(selectedId)}
                >
                  <RotateCcw size={12} /> Reset Default
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, fontSize: 11 }}>
                <label style={{ display: 'grid', gap: 3 }}>
                  <span>Scale: {cfg.scale.toFixed(2)}</span>
                  <input
                    type="range"
                    min="0.1"
                    max="4.0"
                    step="0.05"
                    value={cfg.scale}
                    onChange={(e) => alienModelLoader.updateOverride(selectedId, { scale: parseFloat(e.target.value) })}
                  />
                </label>
                <label style={{ display: 'grid', gap: 3 }}>
                  <span>Offset Y (Height): {cfg.positionOffset[1].toFixed(2)}</span>
                  <input
                    type="range"
                    min="-2.0"
                    max="2.5"
                    step="0.05"
                    value={cfg.positionOffset[1]}
                    onChange={(e) => updateOffset(1, parseFloat(e.target.value))}
                  />
                </label>
                <label style={{ display: 'grid', gap: 3 }}>
                  <span>Offset X: {cfg.positionOffset[0].toFixed(2)}</span>
                  <input
                    type="range"
                    min="-1.5"
                    max="1.5"
                    step="0.05"
                    value={cfg.positionOffset[0]}
                    onChange={(e) => updateOffset(0, parseFloat(e.target.value))}
                  />
                </label>
                <label style={{ display: 'grid', gap: 3 }}>
                  <span>Offset Z: {cfg.positionOffset[2].toFixed(2)}</span>
                  <input
                    type="range"
                    min="-1.5"
                    max="1.5"
                    step="0.05"
                    value={cfg.positionOffset[2]}
                    onChange={(e) => updateOffset(2, parseFloat(e.target.value))}
                  />
                </label>
                <label style={{ display: 'grid', gap: 3 }}>
                  <span>Rotation Y: {Math.round((cfg.rotationOffset[1] * 180) / Math.PI)}°</span>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step="15"
                    value={Math.round((cfg.rotationOffset[1] * 180) / Math.PI)}
                    onChange={(e) => updateRotY(parseFloat(e.target.value))}
                  />
                </label>
              </div>
            </div>

            {/* Animation Mapping Configuration */}
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'rgba(6, 12, 26, 0.85)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800, color: '#39ff14', marginBottom: 8 }}>
                Animation Clip Mapping (จับคู่อัตโนมัติ หรือเลือกชื่อ Clip เองได้)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 8 }}>
                {ANIM_KEYS.map((key) => {
                  const val = cfg.animationMapping[key] || '';
                  return (
                    <label key={key} style={{ display: 'grid', gap: 3, fontSize: 11 }}>
                      <span style={{ color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>{key}</span>
                      {diag.animationClips.length > 0 ? (
                        <select
                          value={val}
                          onChange={(e) =>
                            alienModelLoader.updateOverride(selectedId, {
                              animationMapping: { [key]: e.target.value || undefined },
                            })
                          }
                          style={{
                            background: '#0f172a',
                            color: '#f8fafc',
                            border: '1px solid rgba(255,255,255,0.16)',
                            borderRadius: 6,
                            padding: '5px 7px',
                            fontSize: 11,
                          }}
                        >
                          <option value="">Auto-Match</option>
                          {diag.animationClips.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          placeholder="Auto / Clip name"
                          value={val}
                          onChange={(e) =>
                            alienModelLoader.updateOverride(selectedId, {
                              animationMapping: { [key]: e.target.value || undefined },
                            })
                          }
                          style={{
                            background: '#0f172a',
                            color: '#f8fafc',
                            border: '1px solid rgba(255,255,255,0.14)',
                            borderRadius: 6,
                            padding: '5px 7px',
                            fontSize: 11,
                          }}
                        />
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
