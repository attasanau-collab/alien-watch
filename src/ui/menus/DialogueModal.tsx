import React from 'react';
import { ChevronRight, RotateCcw, Trophy } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';

export const DialogueAndResultOverlay: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const advanceDialogue = useGameStore((s) => s.advanceDialogue);
  const respawnPlayer = useGameStore((s) => s.respawnPlayer);
  const setPhase = useGameStore((s) => s.setPhase);

  if (phase === 'dialogue' && activeDialogue) {
    const line = activeDialogue.lines[activeDialogue.index] || '';
    const isLast = activeDialogue.index + 1 >= activeDialogue.lines.length;

    return (
      <div
        className="ui-interactive"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 45,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          padding: 24,
          background: 'rgba(2, 6, 18, 0.35)',
        }}
        onClick={advanceDialogue}
      >
        <div
          className="sci-panel"
          style={{
            width: 'min(740px, 94vw)',
            padding: '20px 24px',
            borderColor: '#00f5d4',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ fontSize: 11, color: '#00ff88', fontWeight: 800, letterSpacing: '0.14em' }}>
            {activeDialogue.npcRole.toUpperCase()}
          </div>
          <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 10 }}>{activeDialogue.npcName}</div>
          <p style={{ fontSize: 15, lineHeight: 1.65, color: '#e2e8f0', minHeight: 54 }}>{line}</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
            <button className="sci-btn primary" onClick={advanceDialogue}>
              {isLast ? 'ปิดบทสนทนา [E]' : 'ถัดไป [E]'} <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'gameover') {
    return (
      <div
        className="ui-interactive"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 55,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(18, 4, 8, 0.85)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div className="sci-panel" style={{ padding: '32px 40px', textAlign: 'center', borderColor: '#ef4444' }}>
          <div style={{ fontSize: 12, letterSpacing: '0.24em', color: '#ef4444', fontWeight: 800 }}>
            CRITICAL SYSTEM FAILURE
          </div>
          <h1 style={{ fontSize: 38, fontWeight: 900, margin: '8px 0 12px' }}>พ่ายแพ้ในการต่อสู้</h1>
          <p style={{ color: '#cbd5e1', marginBottom: 24 }}>
            Alien Watch กำลังดึงพลังงานสำรองเพื่อฟื้นฟูผู้สวมใส่กลับสู่ Nova City
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button className="sci-btn primary" onClick={respawnPlayer}>
              <RotateCcw size={18} /> ฟื้นคืนชีพที่ Nova City
            </button>
            <button className="sci-btn secondary" onClick={() => setPhase('menu')}>
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'victory') {
    return (
      <div
        className="ui-interactive"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 55,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle, rgba(0, 255, 136, 0.2), rgba(4, 10, 24, 0.92))',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div className="sci-panel" style={{ padding: '34px 44px', textAlign: 'center', maxWidth: 560, borderColor: '#00ff88' }}>
          <Trophy size={46} color="#facc15" style={{ marginBottom: 10 }} />
          <div style={{ fontSize: 12, letterSpacing: '0.24em', color: '#00ff88', fontWeight: 800 }}>
            STORY COMPLETE // NOVA FRONTIER SAVED
          </div>
          <h1 style={{ fontSize: 34, fontWeight: 900, margin: '8px 0 12px' }}>
            ALIEN WATCH: AWAKENED!
          </h1>
          <p style={{ color: '#cbd5e1', lineHeight: 1.65, marginBottom: 24 }}>
            คุณได้เอาชนะ VOID SOVEREIGN และค้นพบความจริงเบื้องหลังพลังทั้ง 10 ร่างแห่ง Alien Watch สำเร็จ!
            คุณสามารถสำรวจ Nova Frontier อัปเกรดร่างต่างดาวทั้ง 10 และทำภารกิจเสริมต่อได้อย่างอิสระ
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="sci-btn primary" onClick={() => setPhase('playing')}>
              สำรวจโลกต่อ (Free Roam)
            </button>
            <button className="sci-btn secondary" onClick={() => setPhase('menu')}>
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
