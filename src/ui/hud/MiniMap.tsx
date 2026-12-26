import React, { useEffect, useRef } from 'react';
import { WORLD_RADIUS, ZONE_LIST } from '../../game/core/constants';
import { runtime } from '../../game/core/runtime';
import { useGameStore } from '../../stores/useGameStore';
import { COLLECTIBLE_CORES, INITIAL_NPCS } from '../../game/missions/missionData';

export const MiniMap: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let rafId = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const cx = w / 2;
          const cy = h / 2;
          const scale = (w / 2 - 8) / WORLD_RADIUS;

          ctx.clearRect(0, 0, w, h);

          // Radar dark background
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, w / 2 - 2, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = 'rgba(4, 11, 26, 0.88)';
          ctx.fillRect(0, 0, w, h);

          // Concentric radar grid
          ctx.strokeStyle = 'rgba(0, 255, 136, 0.14)';
          ctx.lineWidth = 1;
          [0.33, 0.66, 0.96].forEach((r) => {
            ctx.beginPath();
            ctx.arc(cx, cy, (w / 2 - 4) * r, 0, Math.PI * 2);
            ctx.stroke();
          });

          // Draw 5 zones
          ZONE_LIST.forEach((z) => {
            const zx = cx + z.center[0] * scale;
            const zy = cy + z.center[1] * scale;
            ctx.fillStyle = `${z.color}22`;
            ctx.strokeStyle = `${z.color}66`;
            ctx.beginPath();
            ctx.arc(zx, zy, z.radius * scale * 0.78, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });

          const state = useGameStore.getState();

          // Collectible Energy Cores
          COLLECTIBLE_CORES.forEach((core) => {
            if (state.collectedCoreIds.includes(core.id)) return;
            const x = cx + core.position[0] * scale;
            const y = cy + core.position[2] * scale;
            ctx.fillStyle = '#00ff88';
            ctx.beginPath();
            ctx.arc(x, y, 2.3, 0, Math.PI * 2);
            ctx.fill();
          });

          // NPCs
          INITIAL_NPCS.forEach((npc) => {
            const x = cx + npc.position[0] * scale;
            const y = cy + npc.position[2] * scale;
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
          });

          // Enemies & Bosses
          state.enemies.forEach((e) => {
            if (!e.alive) return;
            const er = runtime.enemies.get(e.id);
            const ex = er ? er.position.x : e.spawnPos[0];
            const ez = er ? er.position.z : e.spawnPos[2];
            const x = cx + ex * scale;
            const y = cy + ez * scale;
            ctx.fillStyle = e.isBoss ? '#facc15' : '#ef4444';
            ctx.beginPath();
            ctx.arc(x, y, e.isBoss ? 4.5 : 2.3, 0, Math.PI * 2);
            ctx.fill();
          });

          // Active Main Mission Waypoint pulse
          const mainM = state.missions.find(
            (m) => m.status === 'active' && (m.category === 'main' || m.category === 'boss')
          );
          if (mainM) {
            const wx = cx + mainM.waypoint[0] * scale;
            const wy = cy + mainM.waypoint[2] * scale;
            const pulse = 4 + Math.sin(performance.now() * 0.006) * 2.5;
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(wx, wy, pulse, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Player arrow
          const px = cx + runtime.playerPos.x * scale;
          const py = cy + runtime.playerPos.z * scale;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(-runtime.playerYaw + Math.PI);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(0, -5.5);
          ctx.lineTo(4, 4.5);
          ctx.lineTo(0, 2);
          ctx.lineTo(-4, 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          ctx.restore();

          // Outer Watch Ring
          ctx.strokeStyle = 'rgba(0, 255, 136, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, w / 2 - 2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div style={{ position: 'relative', width: 126, height: 126 }}>
      <canvas ref={canvasRef} width={126} height={126} style={{ display: 'block', borderRadius: '50%' }} />
      <div
        style={{
          position: 'absolute',
          bottom: -16,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 10,
          letterSpacing: '0.08em',
          color: '#00ff88',
          fontWeight: 700,
          whiteSpace: 'nowrap',
          textShadow: '0 1px 4px #000',
        }}
      >
        NOVA RADAR
      </div>
    </div>
  );
};
