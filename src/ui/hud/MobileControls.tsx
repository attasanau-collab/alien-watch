import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Flame, Shield, Sparkles, Watch, Zap } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { inputState } from '../../stores/useInputStore';

/**
 * Responsive Touch Controls for Mobile & Tablet:
 * - Left virtual joystick
 * - Right camera touch-drag area
 * - Dedicated Jump, Attack, Skill 1, Skill 2, Ultimate, Alien Watch & Interact buttons
 * - Landscape rotation advisory on narrow portrait screens
 */
export const MobileControls: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const nearbyInteract = useGameStore((s) => s.nearbyInteract);
  const openWatchWheel = useGameStore((s) => s.openWatchWheel);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const joyOrigin = useRef<{ x: number; y: number } | null>(null);
  const camTouch = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const check = () => {
      const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
      setIsTouchDevice(coarse || window.innerWidth <= 900);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (phase !== 'playing' || !isTouchDevice) return null;

  const maxRadius = 42;

  const onJoyStart = (e: React.TouchEvent) => {
    const t = e.changedTouches[0];
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoy(t.clientX, t.clientY);
  };

  const onJoyMove = (e: React.TouchEvent) => {
    if (!joyOrigin.current) return;
    const t = e.changedTouches[0];
    updateJoy(t.clientX, t.clientY);
  };

  const updateJoy = (cx: number, cy: number) => {
    if (!joyOrigin.current) return;
    const dx = cx - joyOrigin.current.x;
    const dy = cy - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setKnobPos({ x: kx, y: ky });
    inputState.joyX = kx / maxRadius;
    inputState.joyY = ky / maxRadius;
  };

  const onJoyEnd = () => {
    joyOrigin.current = null;
    setKnobPos({ x: 0, y: 0 });
    inputState.joyX = 0;
    inputState.joyY = 0;
  };

  const onCamTouchStart = (e: React.TouchEvent) => {
    if (camTouch.current) return;
    const t = e.changedTouches[0];
    camTouch.current = { id: t.identifier, x: t.clientX, y: t.clientY };
  };

  const onCamTouchMove = (e: React.TouchEvent) => {
    if (!camTouch.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === camTouch.current.id) {
        inputState.lookDeltaX += (t.clientX - camTouch.current.x) * 1.8;
        inputState.lookDeltaY += (t.clientY - camTouch.current.y) * 1.6;
        camTouch.current.x = t.clientX;
        camTouch.current.y = t.clientY;
      }
    }
  };

  const onCamTouchEnd = (e: React.TouchEvent) => {
    const active = camTouch.current;
    if (!active) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === active.id) {
        camTouch.current = null;
        break;
      }
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 25 }}>
      {/* Portrait Mode Hint */}
      <div
        className="portrait-hint"
        style={{
          position: 'absolute',
          top: 8,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(245, 158, 11, 0.92)',
          color: '#020617',
          fontSize: 11,
          fontWeight: 800,
          padding: '4px 12px',
          borderRadius: 99,
          zIndex: 50,
        }}
      >
        แนะนำให้หมุนจอแนวนอน (Landscape) เพื่อการควบคุมที่ดีที่สุด
      </div>

      {/* Right-half Invisible Camera Touch Drag Zone */}
      <div
        onTouchStart={onCamTouchStart}
        onTouchMove={onCamTouchMove}
        onTouchEnd={onCamTouchEnd}
        style={{
          position: 'absolute',
          top: 90,
          right: 0,
          width: '45vw',
          height: '45vh',
          pointerEvents: 'auto',
        }}
      />

      {/* Left Virtual Joystick */}
      <div
        className="ui-interactive"
        onTouchStart={onJoyStart}
        onTouchMove={onJoyMove}
        onTouchEnd={onJoyEnd}
        style={{
          position: 'absolute',
          bottom: 24,
          left: 24,
          width: 118,
          height: 118,
          borderRadius: '50%',
          border: '2px solid rgba(0, 255, 136, 0.45)',
          background: 'rgba(6, 14, 30, 0.55)',
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: '50%',
            background: 'radial-gradient(circle, #00ff88, #00a878)',
            boxShadow: '0 0 16px rgba(0,255,136,0.65)',
            transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
          }}
        />
      </div>

      {/* Right Action Buttons Cluster */}
      <div
        className="ui-interactive"
        style={{
          position: 'absolute',
          bottom: 22,
          right: 20,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 52px)',
          gap: 10,
          pointerEvents: 'auto',
        }}
      >
        <button
          onTouchStart={() => openWatchWheel()}
          onClick={() => openWatchWheel()}
          style={mobileBtnStyle('#00ff88')}
        >
          <Watch size={20} />
        </button>
        <button
          onTouchStart={() => {
            inputState.skill1Pressed = true;
          }}
          style={mobileBtnStyle('#38bdf8')}
        >
          <Zap size={20} />
        </button>
        <button
          onTouchStart={() => {
            inputState.jump = true;
            inputState.jumpPressed = true;
          }}
          onTouchEnd={() => {
            inputState.jump = false;
          }}
          style={mobileBtnStyle('#e2e8f0')}
        >
          <ArrowUp size={22} />
        </button>
        <button
          onTouchStart={() => {
            inputState.skill2Pressed = true;
          }}
          style={mobileBtnStyle('#a855f7')}
        >
          <Shield size={19} />
        </button>
        <button
          onTouchStart={() => {
            inputState.ultimatePressed = true;
          }}
          style={mobileBtnStyle('#facc15')}
        >
          <Sparkles size={20} />
        </button>
        <button
          onTouchStart={() => {
            inputState.attackPressed = true;
          }}
          style={mobileBtnStyle('#ff5500')}
        >
          <Flame size={22} />
        </button>
      </div>

      {/* Mobile Interact Button when near NPC */}
      {nearbyInteract && (
        <button
          className="sci-btn primary ui-interactive"
          onTouchStart={() => {
            inputState.interactPressed = true;
          }}
          onClick={() => {
            inputState.interactPressed = true;
          }}
          style={{
            position: 'absolute',
            bottom: 158,
            right: 24,
            pointerEvents: 'auto',
            padding: '8px 16px',
            fontSize: 12,
          }}
        >
          คุย [E]
        </button>
      )}
    </div>
  );
};

function mobileBtnStyle(color: string): React.CSSProperties {
  return {
    width: 52,
    height: 52,
    borderRadius: '50%',
    border: `2px solid ${color}`,
    background: 'rgba(6, 14, 30, 0.78)',
    color,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: `0 0 12px ${color}44`,
  };
}
