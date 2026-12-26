import React, { Component, ErrorInfo, ReactNode } from 'react';
import { GameScene } from './game/core/GameScene';
import { HUD } from './ui/hud/HUD';
import { MobileControls } from './ui/hud/MobileControls';
import { AlienWatchWheel } from './ui/watch/AlienWatchWheel';
import { MainMenu } from './ui/menus/MainMenu';
import { PauseMenu } from './ui/menus/PauseMenu';
import { DialogueAndResultOverlay } from './ui/menus/DialogueModal';
import { AssetManagerModal } from './ui/dev/AssetManagerModal';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class GameErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ALIEN WATCH Runtime Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#040814',
            color: '#f8fafc',
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div className="sci-panel" style={{ padding: 28, maxWidth: 480 }}>
            <h2 style={{ color: '#ef4444', marginBottom: 10 }}>WebGL Renderer Notice</h2>
            <p style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 18 }}>
              ไม่สามารถเปิดระบบแสดงผล 3D ได้ในขณะนี้: {this.state.message}
            </p>
            <button className="sci-btn primary" onClick={() => window.location.reload()}>
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <GameErrorBoundary>
      <GameScene />
      <MainMenu />
      <HUD />
      <MobileControls />
      <AlienWatchWheel />
      <PauseMenu />
      <DialogueAndResultOverlay />
      <AssetManagerModal />
    </GameErrorBoundary>
  );
}

export default App;
